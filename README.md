# Savings Duration Calculator

A single-file, client-side web app that models how long a portfolio will last under different return assumptions. No backend, no dependencies beyond Chart.js — just drop `index.html` anywhere and open it. An optional second file, `home-prices.txt`, adds local house prices.

## Live demo

[https://josemera.github.io/savings-duration-calculator/](https://josemera.github.io/savings-duration-calculator/)

---

## What it does

You provide an invested/equity starting capital, an optional cash reserve, a monthly spending amount, and optional Social Security income. The calculator simulates your portfolio balance year by year for up to 40 years and tells you either when it runs out or what it grows to.

### The page

- **Your plan**, on the left, holds every input in seven rows: Savings, Spending, Income, Other costs and income, Home, Investments and Spending rules. A closed row shows what it holds. On a phone the plan opens as a sheet from **Edit plan**, and the spending can be nudged from the bar at the bottom.
- **Scenarios**, at the top of Your plan, saves the inputs under a title so you can switch between plans. See [Scenarios](#scenarios).
- **Tested against** picks one of four tests, and **For … years** sets the length of the plan.
- The answer comes first, as a sentence. Under it are the figures behind it, the balance chart, changes that would help (each with a button that makes it), and the year-by-year table.
- The sun/moon button in the header switches between light and dark. The page starts in your system's theme and remembers your choice.

The four tests have plainer names on the page than in the code and the rest of this document:

| On the page | Here and in the code |
|-------------|----------------------|
| Real history (the default) | Backtest |
| Shuffled history | Reshuffle |
| Random markets | Monte Carlo |
| One fixed rate | Fixed rate |

Four return modes let you stress-test different scenarios:

### Fixed rate

Classic calculation using a single annual return rate, applied monthly via compound growth. Good for a quick baseline.

### Reshuffle

Plays the real market years since 1928 in a random order, using the same data and the same stock/bond, tech and fee settings as [Backtest](#backtest). Each year keeps its own stock, bond, T-bill and inflation figures together, and no year comes up twice in a run. The page runs 500 such orders at once and shows the spread of outcomes; **Shuffle 500 new orders ↺** draws a fresh set.

No single year can be better or worse than one that really happened, but the order can be. Shuffling also breaks up long stretches such as the inflation of the 1970s, which only Backtest keeps intact. Results are in today's dollars.

### Monte Carlo

Samples annual returns from a **normal distribution** using your expected return and volatility assumptions. Unlike Reshuffle, Monte Carlo can produce return sequences outside the bounds of the historical dataset — including scenarios that have never occurred but are statistically plausible given the parameters you set.

Four presets are provided as starting points:

| Preset | Expected return | Volatility | Notes |
|--------|----------------|------------|-------|
| Equity | 10% | 17% | Approximates a broad equity index |
| Balanced | 8% | 12% | Mixed equity/bond allocation |
| Aggressive | 12% | 20% | Stocks with some extra tech: Equity plus what a 25% tech tilt added in 1990–2025 (about 2 points of return, 3 of volatility) |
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

Few of today's funds existed for most of this period, so Backtest uses broad asset classes:

| Series | What it is | Source |
|--------|-----------|--------|
| Stocks | S&P 500 including dividends | Aswath Damodaran, NYU Stern |
| Tech (optional, from 1990) | Nasdaq-100 price change, without dividends | FRED |
| Bonds | 10-year US Treasury | Aswath Damodaran, NYU Stern |
| Cash reserve | 3-month T-bill, average rate for the year | Aswath Damodaran, NYU Stern |
| Inflation | CPI-U, December to December | US Bureau of Labor Statistics |
| House prices (used by [Home](#home)) | US house prices, before any selling costs | Aswath Damodaran, NYU Stern |

You choose the stock/bond mix (rebalanced yearly) and an annual fee. Spending and Social Security follow each year's actual inflation, up or down, so the manual inflation and cash-interest controls are hidden in this mode.

#### Tech tilt

**Tilt stocks toward tech from 1990** moves part of the stocks (5–100%, starting at 25%) into the Nasdaq-100 in every year since 1990, rebalanced yearly. Earlier years stay in the S&P 500. It is off by default.

- **It is an extra bet, made in hindsight.** The S&P 500 already holds tech at its market size. The Nasdaq-100 grew 14.0% a year from 1990 to 2025 against 10.7% for the S&P 500, but it lost 73% from 2000 to 2002.
- **It makes good retirements richer more than it makes plans safer.** For $500,000, $4,000 a month, $2,500 of Social Security after 80 months, a 60/40 mix and 25 years, a 50% tilt raises the start years that last from 52 to 53 of 74. A 2000 retirement runs out in year 14 instead of year 20.
- **Few start years are fully affected.** With data through 2025, only 12 full 25-year retirements start in 1990 or later. Earlier ones get tech only for their years from 1990 on.
- Leaving out dividends understates tech's return slightly.

#### Reading the results

- **Start-year strip** — one bar per retirement. A bar rises with the money left at the end, and drops below the line where the money ran out early, deeper the sooner that happened. Pick one to see that retirement in the headline, chart and yearly table.
- **Only full histories count** — a start year counts toward the results only if the whole horizon has data. With data through 2025, that is 69 start years for 30 years (1928–1996) and 59 for 40 years.
- **Newer start years** — shown faded at the right-hand end of the strip, past a dashed line, at their running balance, or below the line if the money already ran out. They are left out of the survival count, safe spending, median lines and distribution charts, because failures show up early while successes take the whole horizon to confirm.
- **One year or all of them** — pick a start year to see that retirement on its own. It is drawn over the band of all start years, and the arrows above the headline step to the year before or after. Pick it again, or **← All start years**, to go back.
- **Today's dollars** — for one retirement, "today" is the year it starts, so its headline, chart and yearly table say, for example, "2002 dollars". Balances in the chart, figures and distribution are adjusted for inflation so start years can be compared. So is every dollar amount in the yearly table, so withdrawals can be checked directly against your monthly spend. Its gains are what investments earned after inflation, which can be negative in a year with a positive return.
- **Safe spending** — an exact answer from the historical record rather than an estimate from random runs. With guardrails on, it also shows how far spending had to be cut. It is marked on the spending slider.
- **What would have made it last** — when some start years ran out, the page works out up to three changes and offers each as a button: the spending that never ran out, spending guardrails, and the longest shorter plan that always lasted. When none ran out, it shows how much more could have been spent.

With no fees or Social Security, a 60/40 mix and a 4% starting withdrawal lasted 30 years in 68 of 69 start years. 1966 was the exception, and the highest rate that always lasted was 3.9%.

This is a record of what happened, not a probability. Start years overlap heavily, so 69 of them contain only about three independent 30-year periods. Taxes are not included, and the data covers US markets only.

#### Yearly data update

Each January a GitHub Action ([update-history.yml](.github/workflows/update-history.yml)) runs [scripts/update-history.mjs](scripts/update-history.mjs), which adds the finished year to `HISTORY` in `index.html` and pushes it to `main`. Start years and horizons adjust by themselves. The data stays inside `index.html` so the page still works as a single file.

- **Sources:** returns from [Damodaran's page](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html), [CPI-U](https://fred.stlouisfed.org/series/CPIAUCNS) and the [Nasdaq-100](https://fred.stlouisfed.org/series/NASDAQ100) from FRED.
- **Checks:** it stops without changing anything if the source layout changes, past figures no longer match, or a new number is implausible or doesn't fit independent Federal Reserve data (S&P 500 price, Nasdaq Composite, Treasury yields, T-bill rates, Case-Shiller house prices). Years already in the table are never edited.
- **By hand:** the **Update data** button in Backtest and Reshuffle modes opens the workflow on GitHub, where the repo owner can press *Run workflow*. It can't start the run by itself, because that needs a GitHub token and anything on a public page can be copied. The app shows when the newest year was added.
- **Timing:** runs repeat from January 14 until the year is in. If it is still missing in mid-February, the run fails.
- **Test it:** run the workflow by hand from the Actions tab with *rehearse* ticked, or `node scripts/update-history.mjs --rehearse`. This rebuilds the latest year from the live sources and changes nothing.
- **Limitation:** GitHub switches off schedules in public repositories after 60 days without activity. If that happens, the **Update data** button in Backtest and Reshuffle modes opens the workflow's page: press *Enable workflow* if it is shown, then *Run workflow*.

#### Distinguishing the two simulation approaches

| | Reshuffle | Monte Carlo |
|---|---|---|
| Source of returns | Real historical years, reordered | Draws from a normal distribution |
| Outcome range | Each year bounded by what happened since 1928 | Unbounded (subject to min/max caps) |
| Question it answers | What if real history repeats in a different order? | What if returns follow a statistical model with these parameters? |
| Tail behavior | Only what history recorded | Configurable — depends on volatility assumption |

---

## Distribution Analysis

**Reshuffle** and **Monte Carlo** always run 500 simulations against your current inputs; there is nothing to start. The 500 market paths stay the same while you change inputs, so a change in the result comes from your plan and not from a new draw. **Shuffle 500 new orders ↺** or **Draw 500 new markets ↺** replaces them.

All 500 runs always simulate to the maximum 40-year horizon. The displayed results — survival rates, depletion counts, table rows — are trimmed to whatever horizon you have selected. Because the paths stay the same, changing the horizon shows a different planning window of the same set of runs.

### Headline and figures

| Figure | Description |
|--------|-------------|
| Headline | Percentage of runs where the portfolio lasted the full selected horizon, with how many ran out and the earliest year one did |
| Typical ending balance | 50th-percentile ending balance across all 500 runs at the selected horizon |
| Worst 1 in 10 | 10th-percentile ending balance |
| Best 1 in 10 | 90th-percentile ending balance |

When some runs ran out, **What would improve the odds** offers spending guardrails and a shorter plan where they help, each with the share of runs that would then last.

### Fan chart

The main balance chart switches from a single line to a **percentile band** showing the 10th, median, and 90th percentile balance at each year across all 500 runs. The shaded band holds the middle 8 in 10 outcomes, with the typical (median) run as the solid line. On a wide screen each line is named at its right-hand end with its final value: Best 1 in 10, Typical, Worst 1 in 10.

### All 500 runs — three views

Under the chart, in a section that stays closed until you open it. Real history has the same three views of its start years.

**Ending balances**

A stacked bar chart binning all 500 runs by final balance at the selected horizon. Blue = lasted · Orange = ran out within the horizon. Click any bar to load the run from that bin whose balance is closest to the bin midpoint.

**Still going**

A probability curve showing what percentage of runs are still solvent at each year from start through the selected horizon. Starts at 100% and falls as runs deplete. When a specific run is loaded, a triangle marker shows where on the curve that run ended.

**Ran out**

A scatter plot with one dot per run that depleted within the selected horizon. The X-axis is the year of depletion; dots are stacked vertically within each year to show how many runs depleted at the same time. Click any dot to load that run. Only runs that depleted within the currently selected horizon appear — runs that deplete after the horizon are counted as survivors.

### Clicking a result

Click any bar or dot to follow that specific run: the headline, figures and yearly table describe it, and the chart draws it over the band of all runs. For a run that ran out, **◀ Ran out in year X** / **Ran out in year Y ▶** above the headline step through the others in order. **← All 500 runs** returns to the overview. Changing an input while a run is shown keeps following the same market, so you can see how it treats a different plan.

---

## Fixed Costs & Changes

Monthly spend, Social Security and savings describe an ordinary month. This section adds what isn't ordinary. Each item has its own dates, chosen as a calendar month and year and counted from the current month.

| Item | What it does | Inflation | Guardrails |
|------|--------------|-----------|------------|
| **Fixed cost** | A payment such as a mortgage or car loan, **on top of** monthly spend, until its last payment | Never raises it | Never cut it |
| **Spending change** | Raises or lowers monthly spend for a period (enter a negative amount to lower it) | Rises with it | Move it along with monthly spend |
| **Income** | A pension, rent or part-time work | Flat, or rising if you tick the box | Not affected |
| **One-time** | A single expense, or money coming in such as a house sale | Entered in today's dollars | Left out of the withdrawal rate |

- Enter monthly spend **without** the fixed costs. The note under it shows the two added together.
- Income beyond a month's costs isn't added to savings. One-time money coming in is added to the invested sleeve.
- Pick an item's heading to collapse it to its name and amount, or to open it for changes. Saved items start collapsed. One whose dates leave it out still shows its warning.
- Every item says where it falls in the plan, and warns when its dates leave it out (already over, or after the horizon).
- In Backtest and Reshuffle the dates become years of retirement: a mortgage with 7 years left runs through the first 7 years of every start year, and those years' actual inflation wears it down.
- Taxes are not modeled.

The yearly table gains a **Fixed costs** column (already part of Withdrawals) and a **One-time** column when they are used.

---

## Home

**Use my home** counts your house as a way to pay for retirement. It is off by default. Its value is shown separately and never counts as savings until it is sold.

| Input | What it does |
|-------|--------------|
| Worth today, Still owed | The house's value and the mortgage balance |
| Mortgage payment | Which of your fixed costs is the mortgage. Its payments stop at the sale, and the balance goes down until then |
| Selling costs | Share of the price lost to agents, fees and moving (default 7%) |
| Sell | **Only if savings run low**, or **After some years**: at the end of that year of retirement, so 10 years into a 1956 start is the end of 1965 |
| Low means under | Sells when savings hold fewer years of withdrawals than this (default 2). A planned sale is moved up if this happens first |
| After the sale | Rent, buy a cheaper home, or neither. Rent rises with inflation and guardrails never cut it |
| Other spending, + or − | What else changes after the move, such as property tax ending or cheaper living abroad |
| House prices vs inflation | Fixed and Monte Carlo only: yearly growth above or below inflation |
| ZIP code | Backtest and Reshuffle: uses local prices |

- Rent, the new home and other spending are entered in today's dollars.
- Results show how many retirements last with and without the house, how often it was sold and the typical year. A diamond on the chart and a ⌂ in the yearly table mark the sale. Hover over the diamond to see the price, selling costs, mortgage and what was added to savings.
- In Backtest those amounts are in the start year's dollars. A sale in year 10 of a 2002 retirement uses what your home would have fetched in 2011, so it can add less than selling today if prices rose more slowly than inflation.
- Safe spending counts on the house, and in Backtest the amount without it is shown too.
- Money from the sale goes into the invested sleeve. With guardrails on, it can undo earlier cuts but doesn't trigger raises above plan.
- Not modeled: taxes on the sale, reverse mortgages, home equity loans, or a sale that takes longer than expected.

### Local prices

House prices differ a lot by area. Since 1991, the worst fall after inflation ranged from 7% to 51% across most ZIP areas, against 30% nationally. With a ZIP code, Backtest and Reshuffle use the [FHFA House Price Index](https://www.fhfa.gov/data/hpi) for its first three digits. Five-digit areas would be a closer match, but half of them have no data before 1991.

- Local prices start in 1976 at the earliest. National prices fill in earlier years and any area without data.
- The data is in `home-prices.txt`, loaded only when a ZIP is entered. The ZIP itself never leaves the browser. If the file can't be loaded, for example when `index.html` is opened straight from disk, national prices are used.
- To add a new year, run `node scripts/update-home-prices.mjs` in spring, after FHFA publishes it. Until then that year uses national prices. National prices update with the yearly job above.

---

## Scenarios

A scenario is a saved copy of every input, with a title and an optional description. Click a title to load it.

- **+ Save as new** saves the inputs on screen. Hover over a title to see its description and the day it was saved. On a phone, the loaded scenario's description is shown under the titles instead.
- A dot on the title means the inputs have changed since the scenario was saved. **Update** saves the changes to it, and **Revert** goes back to the saved inputs.
- Switching away from inputs that aren't saved anywhere, updating and deleting can all be undone for a few seconds.
- The return mode and the horizon are not part of a scenario. They stay as they are when you switch, so every scenario is judged against the same markets. The return assumptions, such as the stock mix, fees and expected return, are part of it.
- Social Security and a house sale are set in time from now. A scenario loaded a year later still says "in 24 months", so check the day it was saved.

**Backup** saves all scenarios to a JSON file, and loads them from one on this or another device. Loading only adds: scenarios that are already there are skipped, and one that differs from its namesake comes in as a copy marked "(from backup)".

---

## Comparing Plans

**Compare with**, at the top of the balance chart, sets another plan next to the one on screen:

- **a scenario**, to compare it with another scenario you load or with any inputs you try. Picking the loaded scenario compares your edits with its saved version.
- **This plan as it is now**, to keep a copy of the current inputs and see what your next changes do, without saving anything.

You then see:

- what you changed, in words
- both plans' results side by side in today's dollars, with the difference
- the other plan as a dotted line on the chart, with its own diamond if it sells the house

When either plan uses a [home](#home), the comparison also shows what the house is worth and savings plus house. Otherwise a plan that sold looks far ahead of one that still owns the house.

- The house counts at what a sale would leave after selling costs and the mortgage. A cheaper home bought after the sale counts the same way.
- If only one plan uses the home, the other counts it as never sold.
- Whether a plan lasts still depends on savings alone. Across many runs, savings plus house is the median of the totals, so the medians above it don't have to add up to it.

Both plans always go through the same markets: the same historical start years, or the very same random paths. Any difference therefore comes from the plan and not from luck. Changing the return mode, the horizon or the start year changes it for both.

Two buttons end the comparison: **Switch to** (or **Go back to**) loads the other plan, and **Stop comparing** leaves the inputs as they are.

---

## Saved Inputs

Inputs, fixed costs, scenarios and the comparison are saved in your browser's local storage and are there when you come back. They stay on that browser and device and are never sent anywhere. Clearing the browser's site data removes them, so [back up](#scenarios) scenarios you want to keep. **Start over** resets the inputs to the defaults and ends the comparison. Scenarios and the light or dark theme are stored separately and survive it.

---

## Spending Guardrails

An optional switch in the Spending rules row. When enabled, monthly spending adjusts up or down each year based on the portfolio's current withdrawal rate relative to the initial withdrawal rate (IWR) at retirement. Both rates count only what savings must cover after Social Security and other income, with fixed costs included and one-time amounts left out.

- If the current withdrawal rate falls below 80% of IWR, spending is **boosted by 10%** (you can afford to spend more)
- If the current withdrawal rate exceeds 120% of IWR, spending is **cut by 10%** (the portfolio needs protection)
- Cuts stop at **70% of the plan** in today's dollars
- **Raise spending up to** sets how far boosts can go, from 100% to 150% of the plan in today's dollars, or no limit (the default). At 100% you never spend more than planned, but spending can still climb back to the plan after a cut
- Fixed costs are never cut or raised. When one ends, or income starts, withdrawals drop, so guardrails may raise spending. Use the limit above to prevent that
- If Social Security covers all spending in the first year there is no starting rate to compare with, so spending stays on plan

A plan that lasts with guardrails may only do so by spending less. Backtest, Reshuffle and Monte Carlo therefore also show how often it would have lasted **without cuts**, and Backtest shows the lowest spending reached.

Guardrail events are recorded in the yearly breakdown table (rows are marked at their left edge) and counted under the headline as raises and cuts for the run.

A change carries forward, so spending stays off plan in later years too. In every such year the Withdrawals amount is marked **▲** (above plan) or **▼** (below plan). Hover, tap or tab to it to see planned spending, spending with guardrails and the effect on that year's withdrawals. When inflation applies, each amount is given both in today's dollars and in the dollars of that year. In Backtest the popup shows the start year's dollars instead of "today's" (2002 dollars for a 2002 start), because each retirement treats your inputs as amounts from the year it begins.

---

## Inflation Adjustment

An optional switch in the Spending rules row. When enabled, a slider sets the annual inflation rate (0–10%, default 3.0%). It applies to Fixed rate and Monte Carlo. Backtest and Reshuffle use each year's actual inflation instead.

### What it adjusts

**Monthly spend** grows each year by the inflation rate. A $4,000/month baseline becomes ~$4,120 in year 1, ~$5,418 in year 10, and ~$9,700 in year 30 at 3% — reflecting the real cost of maintaining the same lifestyle.

**Social Security income** also grows at the inflation rate, starting from year 0 in today's dollars. This matches how SS Cost of Living Adjustments (COLA) work: the benefit accrues real value from the day you enter it, even during the delay period before payments begin. A $2,000/month SS benefit entered today will be worth ~$2,312/month when it starts five years from now.

### Why this doesn't double-count returns

The rates you enter for Fixed rate and Monte Carlo are **nominal**: they include inflation, as market returns are usually quoted. Raising spending with inflation is therefore correct, because the portfolio and the expenses both grow in nominal terms.

### Real value outputs

When inflation is active, two additional outputs appear:

- **Under the headline** — the nominal final balance deflated back to today's purchasing power
- **Real value column in the yearly breakdown table** — each year's ending balance expressed in today's dollars (not in Backtest or Reshuffle, where the whole table already is)
- **Chart tooltip** — hovering over any year on the single-run balance chart shows both the nominal balance and its real value in today's dollars

---

## Safe Spend Finder

Available in Reshuffle, Monte Carlo and Backtest modes. Pick a target share (e.g. 90% of runs) and click **Find**. In Backtest mode the search runs over the historical start years, so the answer is exact. In the other two modes the calculator uses binary search over the same 500 market paths as the results on screen, so setting the spending it finds gives the share it promises. The result shows the amount, the share of runs or start years that lasted, and a button that sets it.

Backtest and Fixed rate also work out, without being asked, the most you could spend and never run out. It is marked on the spending slider.

---

## Inputs

| Input | Description |
|-------|-------------|
| Invested | Your invested/equity sleeve value in dollars |
| Cash reserve | Separate cash sleeve included in total portfolio balance |
| Interest on cash | Annual cash-sleeve interest rate (0–8%) |
| Spending | Your monthly spending in today's dollars (grown by inflation if enabled), without fixed costs |
| Planning horizon | 10, 15, 20, 25, 30, or 40 years |
| Return every year | Fixed return rate (Fixed rate mode only) |
| Stocks / bonds | Backtest and Reshuffle modes — share of the invested sleeve in stocks; the rest is in 10-year Treasuries |
| Tilt stocks toward tech | Backtest and Reshuffle modes — optional; share of stocks (5–100%) held in the Nasdaq-100 from 1990 |
| Yearly fees | Backtest and Reshuffle modes — annual fee taken off returns (0–2%) |
| SS payment | Monthly Social Security income in today's dollars |
| SS starts in | How many months until SS payments begin (0–120 months) |
| Fixed costs & changes | Any number of fixed costs, spending changes, incomes and one-time amounts, each with its own dates |
| Home | Optional toggle. Sells your house when savings run low or after a set number of years, then rents, downsizes or neither |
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

**Headline and figures** — a sentence with the outcome: how long the money lasts and what is left, or in how many retirements or runs it lasted. Under it, for a single run: investment gains across equity and cash sleeves (gains minus losses, so it can be negative), balance change after withdrawals (% of starting savings), SS income received if applicable, and real value in today's dollars if inflation is enabled.

**Chart** — balance trajectory over the selected horizon. In distribution analysis mode, the chart shows a percentile fan (p10/median/p90) instead of a single line. When a specific run is loaded from the scatter plot, the chart shows that run's balance path. Hovering anywhere over the chart shows that point's year and balance, plus its real value in today's dollars when inflation is enabled. The year is the historical one in Backtest mode. The other modes count from the current year, and Reshuffle also names the market year it used.

**Yearly breakdown table** — year-by-year detail including:
- Calendar year (Backtest) or the market year used (Reshuffle), with its inflation
- Annual return applied
- Investment gains (negative in losing years)
- SS and other income received (inflation-adjusted when enabled)
- Fixed costs paid, if any (included in withdrawals)
- Portfolio withdrawals (inflation-adjusted when enabled)
- One-time amounts, if any
- Net change
- Ending balance
- Real value in today's dollars (when inflation is enabled; Backtest and Reshuffle show every dollar column in today's dollars instead)
- Spending per month (with guardrails or fixed costs), and total per month with fixed costs and any rent added, before income
- Guardrail events (highlighted rows when guardrails are enabled), with ▲ or ▼ on withdrawals in every year spending is above or below plan

---

## How returns are applied

Each year's annual return is converted to a monthly compounding rate (`(1 + r)^(1/12) - 1`) and applied month by month to the invested/equity sleeve. The optional cash reserve compounds monthly at the selected cash interest rate. Portfolio withdrawals and SS income are processed each month against the current balances — so the timing of gains and losses within a year affects the result, rather than treating it as a year-end lump sum.

Social Security and other income offset spending and fixed costs each month first. Any remaining spending need is then covered by the cash reserve, then the invested/equity sleeve. If SS and/or the cash reserve fully cover monthly expenses, the invested sleeve is not drawn down during those months.

---

## Deploying to GitHub Pages

1. Create a new GitHub repository
2. Add `index.html` to the root of the repo, plus `home-prices.txt` if you want local house prices
3. Go to **Settings → Pages → Source → Deploy from branch**
4. Select **main** branch, **/ (root)** folder, and save
5. Your app will be live at `https://yourusername.github.io/your-repo-name`

---

## Tech

- Vanilla HTML, CSS, JavaScript — no build step, no framework
- [Chart.js 4.4.1](https://www.chartjs.org/) via CDN for all charts
- Fully client-side — inputs are saved in the browser's local storage and never leave it
