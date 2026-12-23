#!/usr/bin/env node
/**
 * Adds each completed calendar year to the HISTORY table in index.html (Backtest and Reshuffle modes).
 * Runs by itself every January: see .github/workflows/update-history.yml
 *
 *   node scripts/update-history.mjs             add any missing years
 *   node scripts/update-history.mjs --rehearse  drop the latest year, rebuild it from the live
 *                                               sources and compare; never writes
 *
 * Nobody reviews the result before it goes live, so anything unexpected stops the
 * update and leaves index.html alone. Years already in the table are never changed.
 *
 * Exit codes: 0 = updated, already current, or too early in the year; 1 = needs a look.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    rehearse:     { type: 'boolean', default: false },
    file:         { type: 'string', default: fileURLToPath(new URL('../index.html', import.meta.url)) },
    today:        { type: 'string' },  // for tests, YYYY-MM-DD
    'source-dir': { type: 'string' },  // for tests, read saved sources instead of the network
  },
});

const fred = id => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`;
const SOURCES = {
  'returns.html': 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html',
  'cpi.csv':      fred('CPIAUCNS'), // CPI-U, not seasonally adjusted
  'tech.csv':     fred('NASDAQ100'), // Nasdaq-100 price index, daily
  // Only used to cross-check a new year's returns:
  'sp500.csv':    fred('SP500'),    // S&P 500 price index, daily
  'bond10.csv':   fred('DGS10'),    // 10-year Treasury yield, daily
  'bill3.csv':    fred('DTB3'),     // 3-month T-bill rate, daily
  'nasdaq.csv':   fred('NASDAQCOM'), // Nasdaq Composite, daily
  'homes.csv':    fred('CSUSHPINSA'), // Case-Shiller US house prices, monthly, about two months behind
};
const START = '// HISTORY-DATA-START', END = '// HISTORY-DATA-END';
const TECH_FROM = 1990; // rows from this year on carry one more number, the tech return
const seriesFor = year => ['stocks', 'bonds', 'bills', 'infl', 'homes', ...(year >= TECH_FROM ? ['tech'] : [])];
const LIMITS = { stocks: [-60, 80], bonds: [-30, 50], bills: [0, 20], infl: [-15, 25], homes: [-30, 40], tech: [-70, 120] };
const LATE = '02-15'; // still missing after this date means something is wrong, not just early

const round = (n, places) => Number(n.toFixed(places));
const stop = msg => { throw new Error(msg); };

// ── The table in index.html ──────────────────────────────────────────────────

function readTable(html) {
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < a || html.indexOf(START, a + 1) >= 0) stop('HISTORY markers are missing or duplicated in index.html');
  const from = html.indexOf('\n', a) + 1, to = html.lastIndexOf('\n', b) + 1;
  const rows = [...html.slice(from, to).matchAll(/\[([^\]]+)\]/g)].map(m => {
    const n = m[1].split(',').map(Number);
    const series = seriesFor(n[0]);
    if (n.length !== series.length + 1 || n.some(v => !Number.isFinite(v))) stop(`Bad HISTORY row: [${m[1]}]`);
    return { year: n[0], ...Object.fromEntries(series.map((s, i) => [s, n[i + 1]])) };
  });
  if (rows[0]?.year !== 1928) stop('HISTORY should start in 1928');
  rows.forEach((r, i) => { if (r.year !== 1928 + i) stop(`HISTORY skips or repeats a year near ${r.year}`); });
  return { rows, from, to };
}

function writeTable(html, table, rows) {
  const cells = rows.map(r => `[${[r.year, ...seriesFor(r.year).map(s => r[s])].join(',')}]`);
  const lines = [];
  for (let i = 0; i < cells.length; i += 4) lines.push('  ' + cells.slice(i, i + 4).join(', '));
  return html.slice(0, table.from) + lines.join(',\n') + '\n' + html.slice(table.to);
}

// ── Sources ──────────────────────────────────────────────────────────────────

async function load(name) {
  if (args['source-dir']) return readFileSync(`${args['source-dir']}/${name}`, 'utf8');
  let error;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(SOURCES[name], { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      error = e;
      if (attempt < 3) await new Promise(r => setTimeout(r, attempt * 5_000));
    }
  }
  return stop(`Could not fetch ${SOURCES[name]}: ${error.message}`);
}

/** { year: { stocks, bonds, bills, homes } } from Damodaran's page, with columns found by heading. */
function parseReturns(html) {
  const text = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const rows = [...html.matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)]
    .map(r => [...r[0].matchAll(/<td[\s>][\s\S]*?<\/td>/gi)].map(c => text(c[0])));
  const top = rows.findIndex(r => r[0] === 'Year' && r.some(c => c.startsWith('S&P 500 (includes dividends)')));
  if (top < 0) stop("Damodaran's table heading was not found; the page layout may have changed");

  // Each heading appears twice: the yearly return first, then the running value of $100.
  // The running values aren't used, not even as a check: 2025 bonds there contradict the return.
  const columns = Object.entries({ stocks: 'S&P 500 (includes dividends)', bonds: 'US T. Bond', bills: '3-month T.Bill', homes: 'Real Estate' })
    .map(([series, title]) => {
      const at = rows[top].findIndex(c => c.startsWith(title));
      if (at < 0) stop(`No "${title}" column in Damodaran's table`);
      return [series, at];
    });

  const out = {};
  for (const r of rows.slice(top + 1)) {
    if (!/^(19|20)\d\d$/.test(r[0])) break;
    out[r[0]] = Object.fromEntries(columns.map(([series, at]) => {
      if (!/^-?\d+(\.\d+)?%$/.test(r[at] ?? '')) stop(`Unreadable ${series} return for ${r[0]}: "${r[at]}"`);
      return [series, Number(r[at].slice(0, -1))];
    }));
  }
  return out;
}

const parseCsv = csv => csv.trim().split('\n').slice(1)
  .map(l => l.trim().split(',')).filter(([, v]) => v && Number.isFinite(Number(v))).map(([d, v]) => [d, Number(v)]);

/** December-to-December inflation, one decimal, as BLS reports it. */
function inflation(cpi, year) {
  const a = cpi.get(`${year - 1}-12-01`), b = cpi.get(`${year}-12-01`);
  return a && b ? round((b / a - 1) * 100, 1) : null;
}

/** The last close of a year, once the year is over: the series must reach its final days and go past them. */
function yearEnd(series, year) {
  const close = series.filter(([d]) => d.startsWith(`${year}-12-`)).at(-1);
  return close && close[0] >= `${year}-12-28` && series.at(-1)[0] > `${year}-12-31` ? close[1] : null;
}

/** A price index's change over a year in percent, or null if the year isn't complete. */
function priceChange(series, year) {
  const a = yearEnd(series, year - 1), b = yearEnd(series, year);
  return a && b ? (b / a - 1) * 100 : null;
}

/** House price growth over the 12 months to the latest month out for a year, which must be September or later. */
function homeGrowth(homes, year) {
  const last = homes.filter(([d]) => d >= `${year}-09-01` && d <= `${year}-12-01`).at(-1);
  const before = last && homes.find(([d]) => d === `${year - 1}${last[0].slice(4)}`);
  return before ? (last[1] / before[1] - 1) * 100 : null;
}

function techReturn(tech, year) {
  const change = priceChange(tech, year);
  return change === null ? null : round(change, 2);
}

// ── Checks ───────────────────────────────────────────────────────────────────

/** A few small revisions are normal and only reported. Many mean the source now measures something else. */
function compareWithPast(rows, returns, cpi, tech) {
  const changed = [];
  for (const r of rows) {
    if (!returns[r.year]) stop(`Damodaran's table no longer includes ${r.year}`);
    const now = { ...returns[r.year], infl: inflation(cpi, r.year), tech: techReturn(tech, r.year) };
    for (const s of seriesFor(r.year)) {
      if (now[s] === null) stop(`${s === 'tech' ? 'Nasdaq-100' : 'CPI'} data no longer covers ${r.year}`);
      if (Math.abs(now[s] - r[s]) > 0.051) changed.push(`${r.year} ${s}: have ${r[s]}, source now says ${now[s]}`);
    }
  }
  if (changed.length) console.log(`Source differs from ${changed.length} existing figure(s), left as they are:\n  ${changed.slice(0, 10).join('\n  ')}`);
  if (changed.length > 10) stop('Too many past figures differ; the source may have changed its columns or method');
}

function checkRow(row, { sp500, bond10, bill3, nasdaq, homes }) {
  for (const s of seriesFor(row.year)) {
    const [lo, hi] = LIMITS[s];
    if (!(row[s] >= lo && row[s] <= hi)) stop(`${row.year} ${s} of ${row[s]}% is outside the believable range`);
  }
  // Independent checks against market data from the Federal Reserve
  const expect = (name, got, want, below, above) => {
    if (want === null || !Number.isFinite(want)) stop(`No market data to check ${row.year} ${name} against`);
    if (got < want - below || got > want + above) {
      stop(`${row.year} ${name} of ${got}% does not fit market data, which points to about ${want.toFixed(2)}%`);
    }
  };
  // Stocks: the index's price change, plus dividends on top
  expect('stock return', row.stocks, priceChange(sp500, row.year), 0.5, 6);
  // Bonds: a year's coupon plus the repricing of a 10-year bond at the new yield
  const c = yearEnd(bond10, row.year - 1) / 100, y = yearEnd(bond10, row.year) / 100, d = (1 + y) ** -10;
  expect('bond return', row.bonds, (c * (1 - d) / y + d - 1 + c) * 100, 0.75, 0.75);
  // T-bills: the year's average rate
  const rates = bill3.filter(([date]) => date.startsWith(`${row.year}-`)).map(([, v]) => v);
  expect('T-bill return', row.bills, rates.reduce((a, b) => a + b, 0) / rates.length, 0.75, 0.75);
  // Tech: the wider Nasdaq Composite holds the same giants; since 2001 the two were at most 12 points apart
  expect('tech return', row.tech, priceChange(nasdaq, row.year), 15, 15);
  // House prices: December isn't out in January; since 1988 growth to October was at most 3.5 points away
  expect('house price change', row.homes, homeGrowth(homes, row.year), 5, 5);
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const today = args.today ?? new Date().toISOString().slice(0, 10);
  const lastFull = Number(today.slice(0, 4)) - 1;
  const html = readFileSync(args.file, 'utf8');
  const table = readTable(html);
  const known = args.rehearse ? table.rows.slice(0, -1) : table.rows;
  const wantThrough = args.rehearse ? table.rows.at(-1).year : lastFull;

  if (known.at(-1).year >= wantThrough) {
    console.log(`Already current: HISTORY runs through ${known.at(-1).year}.`);
    return;
  }

  const [page, ...csvs] = await Promise.all(Object.keys(SOURCES).map(load));
  const returns = parseReturns(page);
  const [cpiRows, tech, sp500, bond10, bill3, nasdaq, homes] = csvs.map(parseCsv);
  const cpi = new Map(cpiRows);
  compareWithPast(known, returns, cpi, tech);

  const rows = [...known];
  for (let year = known.at(-1).year + 1; year <= wantThrough; year++) {
    const infl = inflation(cpi, year), techYear = techReturn(tech, year);
    if (!returns[year] || infl === null || techYear === null) {
      const msg = `${year} is not complete yet (returns: ${returns[year] ? 'yes' : 'no'}, December CPI: ${infl !== null ? 'yes' : 'no'}, Nasdaq-100: ${techYear !== null ? 'yes' : 'no'}).`;
      if (year < lastFull || today.slice(5) >= LATE) stop(`${msg} It should be by now.`);
      console.log(`${msg} Will try again on the next run.`);
      break;
    }
    const row = { year, ...returns[year], infl, tech: techYear };
    checkRow(row, { sp500, bond10, bill3, nasdaq, homes });
    rows.push(row);
    console.log(`${year}: stocks ${row.stocks}%, bonds ${row.bonds}%, T-bills ${row.bills}%, inflation ${row.infl}%, house prices ${row.homes}%, tech ${row.tech}%`);
  }
  if (rows.length === known.length) return;

  const updated = writeTable(html, table, rows);
  readTable(updated); // must still parse with no gaps
  if (args.rehearse) {
    if (updated !== html) stop('Rehearsal rebuilt the latest year differently from what index.html has');
    console.log(`Rehearsal passed: ${wantThrough} rebuilt from the live sources matches index.html exactly.`);
    return;
  }
  const stamp = /(const HISTORY_UPDATED = ')\d{4}-\d\d-\d\d(')/;
  if (!stamp.test(updated)) stop('HISTORY_UPDATED is missing from index.html');
  writeFileSync(args.file, updated.replace(stamp, `$1${today}$2`)); // shown as "Last updated" in the app
  console.log(`Updated HISTORY through ${rows.at(-1).year}.`);
}

main().catch(e => { console.error(`STOPPED, nothing written: ${e.message}`); process.exitCode = 1; });
