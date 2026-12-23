#!/usr/bin/env node
/**
 * Rebuilds home-prices.txt: yearly house price changes for each three-digit ZIP area, from the
 * FHFA House Price Index. Run it by hand once a year, after FHFA adds the finished year (spring):
 *
 *   node scripts/update-home-prices.mjs                  download and rebuild
 *   node scripts/update-home-prices.mjs --source x.xlsx  use a saved copy instead
 *
 * Until then the app uses national prices for the missing year. One line per area:
 * "331 1976 81,161,..." = ZIP 331xx, first year, then each year's change in tenths of a percent.
 * Anything unexpected stops the script and leaves the file alone.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { inflateRawSync } from 'node:zlib';

const { values: args } = parseArgs({ options: {
  source: { type: 'string' },
  out:    { type: 'string', default: fileURLToPath(new URL('../home-prices.txt', import.meta.url)) },
} });
const URL_ZIP3 = 'https://www.fhfa.gov/hpi/download/annual/hpi_at_zip3.xlsx';
const stop = msg => { throw new Error(msg); };

/** The text files inside an .xlsx, which is a zip archive. */
function unzip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) stop('The download is not an .xlsx file');
  const files = {};
  for (let i = 0, at = buf.readUInt32LE(end + 16); i < buf.readUInt16LE(end + 10); i++) {
    const [method, size, nameLen, extra, comment, local] = [buf.readUInt16LE(at + 10), buf.readUInt32LE(at + 20),
      buf.readUInt16LE(at + 28), buf.readUInt16LE(at + 30), buf.readUInt16LE(at + 32), buf.readUInt32LE(at + 42)];
    const name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    const from = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(from, from + size);
    if (/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(name)) files[name] = (method === 8 ? inflateRawSync(data) : data).toString('utf8');
    at += 46 + nameLen + extra + comment;
  }
  return files;
}

/** Rows of the first sheet, as { A: '010', B: '1975', ... } */
function sheetRows(files) {
  const plain = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join('');
  const strings = [...(files['xl/sharedStrings.xml'] ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => plain(m[1]));
  const sheet = files['xl/worksheets/sheet1.xml'] ?? stop('No worksheet in the file');
  return [...sheet.matchAll(/<row\s[^>]*>([\s\S]*?)<\/row>/g)].map(row =>
    Object.fromEntries([...row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(([, col, attrs, body = '']) => {
      const value = body.match(/<v>([^<]*)<\/v>/)?.[1];
      return [col, attrs.includes('t="s"') ? strings[Number(value)] : value ?? plain(body)];
    })));
}

async function main() {
  let buf;
  if (args.source) buf = readFileSync(args.source);
  else {
    const res = await fetch(URL_ZIP3, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(90_000) });
    if (!res.ok) stop(`FHFA answered HTTP ${res.status}`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  const rows = sheetRows(unzip(buf));
  const top = rows.findIndex(r => r.A === 'Three-Digit ZIP Code' && r.B === 'Year' && r.D === 'HPI');
  if (top < 0) stop('The column headings changed');

  const levels = new Map(); // index level by year, with null where FHFA had too few sales
  for (const { A: zip, B: year, D: hpi } of rows.slice(top + 1)) {
    if (!/^\d{3}$/.test(zip ?? '')) continue;
    if (!levels.has(zip)) levels.set(zip, { first: Number(year), hpi: [] });
    const area = levels.get(zip);
    if (Number(year) !== area.first + area.hpi.length) stop(`ZIP ${zip} skips or repeats a year near ${year}`);
    area.hpi.push(Number(hpi) > 0 ? Number(hpi) : null);
  }

  const list = [...levels].map(([zip, { first, hpi }]) => {
    while (hpi.length && hpi.at(-1) === null) hpi.pop();
    // Spread the growth over missing years evenly
    hpi.forEach((v, i) => {
      if (v !== null) return;
      const next = hpi.findIndex((w, j) => j > i && w !== null);
      hpi[i] = hpi[i - 1] * (hpi[next] / hpi[i - 1]) ** (1 / (next - i + 1));
    });
    let changes = hpi.slice(1).map((v, i) => v / hpi[i] - 1);
    first++;
    // Early jumps this large come from a handful of sales, so start after the last one
    const jump = changes.findLastIndex((c, i) => first + i < 1990 && Math.abs(c) > 0.4);
    changes = changes.slice(jump + 1);
    first += jump + 1;
    if (changes.some(c => !(Math.abs(c) < 0.6))) stop(`Unbelievable change for ZIP ${zip}`);
    return [zip, { first, changes: changes.map(c => Math.round(c * 1000)) }];
  }).filter(([, a]) => a.changes.length).sort(([a], [b]) => a < b ? -1 : 1);
  const last = Math.max(...list.map(([, a]) => a.first + a.changes.length - 1));
  const text = list.map(([zip, a]) => `${zip} ${a.first} ${a.changes.join(',')}`).join('\n') + '\n';
  if (list.length < 800) stop(`Only ${list.length} areas; there should be over 800`);

  const old = existsSync(args.out) ? readFileSync(args.out, 'utf8') : '';
  if (text === old) { console.log(`Already current: ${list.length} areas through ${last}.`); return; }
  writeFileSync(args.out, text);
  console.log(`Wrote ${list.length} areas through ${last}.`);
}

main().catch(e => { console.error(`STOPPED, nothing written: ${e.message}`); process.exitCode = 1; });
