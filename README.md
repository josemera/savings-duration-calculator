# Savings Duration Calculator

A single-file, client-side web app that models how long a portfolio will last under different return assumptions. No backend, no dependencies beyond Chart.js — just drop `index.html` anywhere and open it.

## Live demo

[https://josemera.github.io/savings-duration-calculator/](https://josemera.github.io/savings-duration-calculator/)

---

## What it does

You provide an invested/equity starting capital, an optional cash reserve, a monthly spending amount, and optional Social Security income. The calculator simulates your portfolio balance year by year for up to 40 years and tells you either when it runs out or what it grows to.

Five return modes let you stress-test different scenarios:

### Fixed rate

Classic calculation using a single annual return rate, applied monthly via compound growth. Good for a quick baseline.

### Historical sequence

Uses 14 real annual returns from a mixed-allocation portfolio starting in January 2012. The portfolio composition at the time the returns were recorded was:

| Ticker | Allocation | Description |
|--------|-----------|-------------|
| VPU    | 30%       | Vanguard Utilities ETF |
| IYF    | 25%       | iShares U.S. Financials ETF |
| SCHD   | 15%       | Schwab U.S. Dividend Equity ETF |
| IVV    | 10%       | iShares Core S&P 500 ETF |
| VTI    | 5%        | Vanguard Total Stock Market ETF |
| QQQ    | 5%        | Invesco Nasdaq-100 ETF |
| SMH    | 5%        | VanEck Semiconductor ETF |
| VGT    | 5%        | Vanguard Information Technology ETF |

Returns are applied in order and cycle after year 14. The sequence captures the actual sequence-of-returns effect of this allocation — including a significant down year (~−21%) partway through the cycle.

The 14 annual total returns are:

| Seq | Year | Return | | Seq | Year | Return |
|-----|------|--------|-|-----|------|--------|
| 1   | 2012 | +11.9% | | 8   | 2019 | +39.8% |
| 2   | 2013 | +32.9% | | 9   | 2020 | +30.9% |
| 3   | 2014 | +16.4% | | 10  | 2021 | +34.2% |
| 4   | 2015 | +0.3%  | | 11  | 2022 | −21.0% |
| 5   | 2016 | +19.0% | | 12  | 2023 | +36.1% |
| 6   | 2017 | +26.3% | | 13  | 2024 | +27.8% |
| 7   | 2018 | −5.9%  | | 14  | 2025 | +28.9% |

### Historical reshuffle

Takes the same 14 historical returns but draws them in a random order, refilling and reshuffling the pool every 14 years. Hit **Reshuffle ↺** to run a new scenario.

This is **bootstrapped resampling** — the outcome range is bounded by real historical experience rather than a theoretical distribution. Returns that never occurred historically cannot appear.

Click **Run Analysis ▶** to run 500 shuffles at once and see the full distribution of outcomes.

### Monte Carlo

Samples annual returns from a **normal distribution** using your expected return and volatility assumptions. Unlike Historical reshuffle, Monte Carlo can produce return sequences outside the bounds of the historical dataset — including scenarios that have never occurred but are statistically plausible given the parameters you set.

Four presets are provided as starting points:

| Preset | Expected return | Volatility | Notes |
|--------|----------------|------------|-------|
| Equity | 10% | 17% | Approximates a broad equity index |
| Balanced | 8% | 12% | Mixed equity/bond allocation |
| Aggressive | 19% | 21% | Approximates the 2012–2025 historical dataset |
| Stress Test | 10% | 28% | Market-average returns with elevated volatility |

#### Monte Carlo inputs

| Input | Description |
|-------|-------------|
| Expected return (%/yr) | Long-run annual mean return the distribution is centered on |
| Annual volatility (%) | Standard deviation of annual returns |
| Mean reversion | How strongly each year's expected return is pulled back toward the mean after an outlier year. 0 = pure independent draws; 0.25 = nudge 25% back toward mean; 0.5 = snap halfway back each year |
| Max annual loss (%) | Hard floor on any single sampled annual return. Default 35% prevents tail draws below −35% that have no precedent in diversified-portfolio history |
| Max annual gain (%) | Hard ceiling on any single sampled annual return. Default 50% prevents outlier draws above the historical maximum |

#### How mean reversion works

Without mean reversion, each year is sampled independently, which allows unrealistically long streaks of consecutive losses because real markets tend to partially recover after bad years. With mean reversion coefficient *k*, the expected return for each year is adjusted by:

```
adjustedMean = mean + k × (mean − prevReturn)
```

After a large loss, `adjustedMean` is higher than the long-run mean — making recovery years more likely. The year is still sampled from a normal distribution using the adjusted mean, so there is still substantial variance.

### Backtest

Retires you in every year since 1928 and shows which of those retirements would have lasted. It uses actual US returns and inflation, so the Great Depression and the 1970s are both in there.

The ETFs in the 14-year dataset didn't exist for most of this period, so Backtest models the broad asset classes underneath instead:

| Series | What it is | Source |
|--------|-----------|--------|
| Stocks | S&P 500 including dividends | Aswath Damodaran, NYU Stern |
| Bonds | 10-year US Treasury | Aswath Damodaran, NYU Stern |
| Cash reserve | 3-month T-bill, average rate for the year | Aswath Damodaran, NYU Stern |
| Inflation | CPI-U, December to December | US Bureau of Labor Statistics |

You choose the stock/bond mix (rebalanced yearly) and an annual fee. Spending and Social Security follow each year's actual inflation, up or down, so the manual inflation and cash-interest controls are hidden in this mode.

- **Start-year grid** — one box per retirement. Pick one to load its chart, cards and yearly table.
- **Only full histories count** — a start year counts toward the results only if the whole horizon has data. With data through 2025, that is 69 start years for 30 years (1928–1996) and 59 for 40 years.
- **Newer start years** — shown in their own group as running balances: gray if still going, red if the money already ran out. They are left out of the survival count, safe spending, median lines and distribution charts, because failures show up early while successes take the whole horizon to confirm.
- **One year or all of them** — pick a start year to see that retirement on its own. Pick it again, or press **✕ Clear** on the chart, to go back to the median and percentiles of all start years.
- **Today's dollars** — balances in the chart, cards and distribution are adjusted for inflation so start years can be compared. So is every dollar amount in the yearly table, so withdrawals can be checked directly against your monthly spend. Its gains are what investments earned after inflation, which can be negative in a year with a positive return.
- **Safe spending** — an exact answer from the historical record rather than an estimate from random runs. With guardrails on, it also shows how far spending had to be cut.

With no fees or Social Security, a 60/40 mix and a 4% starting withdrawal lasted 30 years in 68 of 69 start years. 1966 was the exception, and the highest rate that always lasted was 3.9%.

This is a record of what happened, not a probability. Start years overlap heavily, so 69 of them contain only about three independent 30-year periods. Taxes are not included, and the data covers US markets only.

#### Yearly data update

Each January a GitHub Action ([update-history.yml](.github/workflows/update-history.yml)) runs [scripts/update-history.mjs](scripts/update-history.mjs), which adds the finished year to `HISTORY` in `index.html` and pushes it to `main`. Start years and horizons adjust by themselves. The data stays inside `index.html` so the page still works as a single file.

- **Sources:** returns from [Damodaran's page](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html), CPI-U from [FRED](https://fred.stlouisfed.org/series/CPIAUCNS).
- **Checks:** it stops without changing anything if the source layout changes, past figures no longer match, or a new number is implausible or doesn't fit independent Federal Reserve data (S&P 500 price, Treasury yields, T-bill rates). Years already in the table are never edited.
- **By hand:** the **Update data** button in Backtest mode opens the workflow on GitHub, where the repo owner can press *Run workflow*. It can't start the run by itself, because that needs a GitHub token and anything on a public page can be copied. The app shows when the newest year was added.
- **Timing:** runs repeat from January 14 until the year is in. If it is still missing in mid-February, the run fails.
- **Test it:** run the workflow by hand from the Actions tab with *rehearse* ticked, or `node scripts/update-history.mjs --rehearse`. This rebuilds the latest year from the live sources and changes nothing.
- **Limitation:** GitHub switches off schedules in public repositories after 60 days without activity. If that happens, the **Update data** button in Backtest mode opens the workflow's page: press *Enable workflow* if it is shown, then *Run workflow*.

The 14 ETF returns used by the Historical modes are not part of this update.

#### Distinguishing the two simulation approaches

| | Historical reshuffle | Monte Carlo |
|---|---|---|
| Source of returns | Real historical years, reordered | Draws from a normal distribution |
| Outcome range | Bounded by 14 historical values | Unbounded (subject to min/max caps) |
| Question it answers | What if real history repeats in a different order? | What if returns follow a statistical model with these parameters? |
| Tail behavior | Only what history recorded | Configurable — depends on volatility assumption |

---

## Distribution Analysis

Available in both **Historical reshuffle** and **Monte Carlo** modes. Click **Run Analysis ▶** to run 500 simulations against your current inputs and visualize the spread of outcomes.

All 500 runs always simulate to the maximum 40-year horizon. The displayed results — survival rates, depletion counts, table rows — are trimmed to whatever horizon you have selected. Changing the horizon after running analysis updates the display without re-running the simulations, so you can explore different planning windows against the same set of runs.

### Summary cards

| Card | Description |
|------|-------------|
| Survived N yrs | Percentage of runs where the portfolio lasted the full selected horizon. Green ≥ 80%, blue ≥ 50%, red below 50%. Updates immediately when you change the horizon. |
| Median final bal | 50th-percentile ending balance across all 500 runs at the selected horizon |
| Earliest depletion | The earliest year any run depleted within the horizon (worst case) |
| Best outcome | Highest final balance among surviving runs at the selected horizon |

### Fan chart

The main balance chart switches from a single line to a **percentile band** showing the 10th, median, and 90th percentile balance at each year across all 500 runs. The shaded band represents the middle range of outcomes. The 10th percentile line is red (worst decile), the 90th percentile line is green (best decile).

### Scatter plot — three views

**Histogram tab**

A stacked bar chart binning all 500 runs by final balance at the selected horizon. Green bars = survived · Red bars = depleted within the horizon. Click any bar to load the run from that bin whose balance is closest to the bin midpoint.

**Survival tab**

A probability curve showing what percentage of runs are still solvent at each year from start through the selected horizon. Starts at 100% and falls as runs deplete. When a specific run is loaded, a gold triangle marker shows where on the curve that run ended.

**Depletions tab**

A scatter plot with one dot per run that depleted within the selected horizon. The X-axis is the year of depletion; dots are stacked vertically within each year to show how many runs depleted at the same time. Click any dot to load that run. Only runs that depleted within the currently selected horizon appear — runs that deplete after the horizon are counted as survivors.

### Clicking a result

Click any bar or dot in the scatter plot to load that specific run into the main balance chart, stat cards, and yearly breakdown table. The table title identifies which run you are viewing and its outcome. In the Depletions tab, the table title shows **◀ Yr X** / **Yr Y ▶** navigation buttons to step through depleted runs in order of depletion year. Click **Reshuffle ↺** / **Sample New Path ↺** or **Run Analysis ▶** to return to the distribution view.

---

## Spending Guardrails

An optional toggle in the Adjustments section. When enabled, monthly spending adjusts up or down each year based on the portfolio's current withdrawal rate relative to the initial withdrawal rate (IWR) at retirement. Both rates count only what savings must cover after Social Security.

- If the current withdrawal rate falls below 80% of IWR, spending is **boosted by 10%** (you can afford to spend more)
- If the current withdrawal rate exceeds 120% of IWR, spending is **cut by 10%** (the portfolio needs protection)
- Cuts stop at **70% of the plan** in today's dollars
- **Raise spending up to** sets how far boosts can go, from 100% to 150% of the plan in today's dollars, or no limit (the default). At 100% you never spend more than planned, but spending can still climb back to the plan after a cut
- If Social Security covers all spending in the first year there is no starting rate to compare with, so spending stays on plan

A plan that lasts with guardrails may only do so by spending less. Backtest, Historical reshuffle and Monte Carlo therefore also show how often it would have lasted **without cuts**, and Backtest shows the lowest spending reached.

Guardrail events are recorded in the yearly breakdown table (rows are highlighted) and summarized in a stat card showing total boost and cut events for the run.

A change carries forward, so spending stays off plan in later years too. In every such year the Withdrawals amount is marked **▲** (above plan) or **▼** (below plan). Hover, tap or tab to it to see planned spending, spending with guardrails and the effect on that year's withdrawals. When inflation applies, each amount is given both in today's dollars and in the dollars of that year.

---

## Inflation Adjustment

An optional toggle in the Adjustments section. When enabled, a slider sets the annual inflation rate (0–10%, default 3.0%).

### What it adjusts

**Monthly spend** grows each year by the inflation rate. A $4,000/month baseline becomes ~$4,120 in year 1, ~$5,418 in year 10, and ~$9,700 in year 30 at 3% — reflecting the real cost of maintaining the same lifestyle.

**Social Security income** also grows at the inflation rate, starting from year 0 in today's dollars. This matches how SS Cost of Living Adjustments (COLA) work: the benefit accrues real value from the day you enter it, even during the delay period before payments begin. A $2,000/month SS benefit entered today will be worth ~$2,312/month when it starts five years from now.

### Why this doesn't double-count returns

The 14 historical returns used by this calculator are **nominal** — inflation was already embedded in the market performance of those years. Applying a separate inflation rate to spending is therefore correct: you're modeling a portfolio that grows at historical nominal rates while expenses rise in nominal terms alongside them.

### Real value outputs

When inflation is active, two additional outputs appear:

- **Real value at yr N stat card** — the nominal final balance deflated back to today's purchasing power
- **Real value column in the yearly breakdown table** — each year's ending balance expressed in today's dollars (not in Backtest, where the whole table already is)
- **Chart tooltip** — hovering over any year on the single-run balance chart shows both the nominal balance and its real value in today's dollars

---

## Safe Spend Finder

Available in Historical reshuffle, Monte Carlo and Backtest modes. Enter a target survival probability (e.g. 90%) and click **Find ▶**. In Backtest mode the search runs over the historical start years, so the answer is exact. In the other two modes the calculator uses binary search over 500-run batches to find the highest monthly spend that meets the target, then verifies the result with a second 500-run pass. The result shows the safe spend amount and the verified survival rate.

---

## Inputs

| Input | Description |
|-------|-------------|
| Starting capital | Your invested/equity sleeve value in dollars |
| Cash reserve | Separate cash sleeve included in total portfolio balance |
| Cash interest | Annual cash-sleeve interest rate (0–8%) |
| Monthly spend | Your spending in today's dollars (grown by inflation if enabled) |
| Planning horizon | 10, 15, 20, 25, 30, or 40 years |
| Annual rate | Fixed return rate (Fixed rate mode only) |
| Stocks / bonds | Backtest mode — share of the invested sleeve in stocks; the rest is in 10-year Treasuries |
| Yearly fees | Backtest mode — annual fee taken off returns (0–2%) |
| SS payment | Monthly Social Security income in today's dollars |
| SS starts in | How many months until SS payments begin (0–120 months) |
| Inflation adjustment | Optional toggle. Slider sets annual rate (default 3.0%) |
| Spending guardrails | Optional toggle. Adjusts spend ±10% based on withdrawal rate drift, never below 70% of plan |
| Raise spending up to | With guardrails on — highest spending that boosts can reach, 100–150% of plan or no limit (default) |
| Expected return | Monte Carlo mode — annual mean return (%) |
| Annual volatility | Monte Carlo mode — standard deviation of annual returns (%) |
| Mean reversion | Monte Carlo mode — strength of pull back toward mean after outliers (0–0.5) |
| Max annual loss | Monte Carlo mode — floor on any single year's sampled return (default 35%) |
| Max annual gain | Monte Carlo mode — ceiling on any single year's sampled return (default 50%) |

---

## Output

**Stat cards** — balance at horizon (or depletion year), investment gains across equity and cash sleeves (gains minus losses, so it can be negative), balance change after withdrawals (% of starting savings), SS income received if applicable, and real value in today's dollars if inflation is enabled.

**Chart** — balance trajectory over the selected horizon. In distribution analysis mode, the chart shows a percentile fan (p10/median/p90) instead of a single line. When a specific run is loaded from the scatter plot, the chart shows that run's balance path. Hovering anywhere over the chart shows that point's year and balance, plus its real value in today's dollars when inflation is enabled. The year is the historical one in Backtest mode; the other modes count from the current year and name the historical year whose return was used.

**Yearly breakdown table** — year-by-year detail including:
- Sequence year (Historical sequence and Historical reshuffle modes)
- Annual return applied
- Investment gains (negative in losing years)
- SS income received (inflation-adjusted when enabled)
- Portfolio withdrawals (inflation-adjusted when enabled)
- Net change
- Ending balance
- Real value in today's dollars (when inflation is enabled; Backtest shows every dollar column in today's dollars instead)
- Guardrail events (highlighted rows when guardrails are enabled), with ▲ or ▼ on withdrawals in every year spending is above or below plan

---

## How returns are applied

Each year's annual return is converted to a monthly compounding rate (`(1 + r)^(1/12) - 1`) and applied month by month to the invested/equity sleeve. The optional cash reserve compounds monthly at the selected cash interest rate. Portfolio withdrawals and SS income are processed each month against the current balances — so the timing of gains and losses within a year affects the result, rather than treating it as a year-end lump sum.

Social Security income offsets spending each month first. Any remaining spending need is then covered by the cash reserve, then the invested/equity sleeve. If SS and/or the cash reserve fully cover monthly expenses, the invested sleeve is not drawn down during those months.

---

## Deploying to GitHub Pages

1. Create a new GitHub repository
2. Add `index.html` to the root of the repo
3. Go to **Settings → Pages → Source → Deploy from branch**
4. Select **main** branch, **/ (root)** folder, and save
5. Your app will be live at `https://yourusername.github.io/your-repo-name`

---

## Tech

- Vanilla HTML, CSS, JavaScript — no build step, no framework
- [Chart.js 4.4.1](https://www.chartjs.org/) via CDN for all charts
- Fully client-side — no data leaves the browser
