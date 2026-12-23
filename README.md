# Meridian

Meridian combines the Finance Valuation Toolkit with a market dashboard and a global macro news map. The original DCF, earnings, simulation, workbook and research tools share the same navigation and retain the version 1 model format.

## Start here

Extract the ZIP. For automatic market and news updates, start Node.js 18 or newer from the extracted folder. A current Node.js LTS release is recommended. No package installation is required.

```sh
npm start
```

Open [Markets](http://127.0.0.1:3000/) or [Global macro](http://127.0.0.1:3000/macro.html). Stop the server with Ctrl+C. If the port is busy, set the PORT environment variable. The server binds to the loopback address by default. Keep it private. There are no application user accounts or access roles.

For offline work, open `index.html` directly in a browser that supports local files. Quotes and news use the included dated snapshots. Company models, simulations and exports run in the browser. The separate AI trade monitor can request its own daily feed when opened.

## Markets

* Select a benchmark, a watchlist row or a sector tile to change the instrument. Press **Ctrl+K**, **⌘K** or **/** to search the 40 instruments and analysis tools. Use the arrow keys and Enter to select a result.
* Choose a date range and a candlestick, line or area chart. Select **Indicators** for 20, 50 or 200-session simple moving averages and volume. Averages use preceding sessions outside the displayed window when available.
* Hover or tap for a daily bar. Click the chart and scroll to zoom. Drag to pan. Arrow keys inspect bars, **+** and **−** zoom, and **Home** resets the range. The chart menu exports visible daily candles to CSV.
* **Compare** rebases both prices to the first common close within the visible range. When the comparison instrument has no bar on a later primary date, the chart carries its last available close. Returns exclude reinvested distributions.
* **Risk** (in chart options on smaller screens) shows period price return, annualized volatility, maximum drawdown and beta against the S&P 500. See [Market data and calculations](MARKETS.md).
* Use **+** on the watchlist to add instruments, the list name to switch lists and the options menu to reorder, remove, rename or export. The bell creates local, one-time price alerts against the latest available provider price. Open Markets to check them. These checks can miss levels reached between refreshes.
* From an equity chart, choose **Use price in valuation** in the chart menu. Alternatively select **Import market price** in Valuation. Review issuer, currency, date, unit scale and current model before applying the price. Applying also appends a source note. No figures follow the feed automatically, and no other financial assumptions are imported.
* The initial model is a fictional example. Enter or import financials for your target before relying on a valuation. The separate NVIDIA case uses figures in the supplied case study and illustrative projections.

## Global macro

Open **Macro**. Select a region or colored topic, a financial center on the map, or a publisher in **Sources**. Use the map controls to zoom, drag to pan, and select a city from the menu where pins overlap. Search by headline, country or city. Select a story for its timestamp and publisher link, or bookmark it for later. Saved stories keep the original headline, short excerpt if available and source URL in your browser. Some publisher links require a subscription.

The Node server checks a fixed list of 11 RSS sources. It filters up to 28 days of economic news by headline keywords, assigns an approximate financial or policy center, removes duplicates and retains up to seven stories per source. Official central bank feeds use the issuer's location. Pins use the topic of the newest story at a hub. Each region's share counts the matching stories in this feed. Coverage is selective and automated location and topic assignments can be wrong.

The Markets and Macro pages check for news every ten minutes while visible. Feed status and retrieval time are available on the Macro page. If a publisher is unavailable, its prior headlines can remain. Run `node news-feed.js` followed by `npm run snapshot` to rebuild the included news snapshot. Regenerating price history is covered in [MARKETS.md](MARKETS.md).

## Handling data

Daily market updates can be delayed, incomplete or unavailable. Prices come from the public Yahoo Finance chart endpoint. Verify quotes, filings and headlines at source. This research tool has no market-data service guarantee. Commercial or team deployment calls for licensed market and news rights, authentication, secure persistence and validation against the organization's controls.

Watchlists, preferences, alerts, bookmarks and model drafts are local to the browser and origin. Export important models before switching devices, addresses or browsers. The fixed market and news feeds do not receive model inputs. An optional SEC lookup sends the requested identifier to the server. The optional AI trade monitor contacts Market History with its preset list.

Map outlines use [Natural Earth](https://www.naturalearthdata.com/), public domain, via world-atlas. Local assets include [Inter](assets/inter-license.txt), [Lucide](assets/lucide-license.txt) and [instrument marks](icons/CREDITS.md).

## Explore the toolkit

| Workspace | What to try |
| --- | --- |
| AI trade monitor | Track 12 AI-linked stocks against SPY, replay stress flags, investigate outliers and check capital spending. |
| Learn finance | Explore financial history, look up terms and test your knowledge with short quizzes. |
| Valuation | Build a DCF, calculate WACC, compare peers and reconcile the equity bridge. |
| Reverse DCF & simulation | Enter a price, solve for implied growth and run 10,000 seeded valuations. Download the underlying draws. |
| LBO & M&A | Compare sponsor returns, interest and debt paydown. Test whether a purchase increases buyer EPS. |
| Health & allocation | Review liquidity, leverage and margins. Split spare cash between dividends, repurchases, new investments and debt repayment. |
| SEC filings | Look up a ticker or CIK, inspect three years of selected annual statement items and start a model from the most recent year. |
| Investment thesis | Combine scenarios, market expectations and risk checks with your own evidence and dated catalysts. Download a text draft. |
| Earnings Insights | Forecast the next quarter. Save estimates to the surprise tracker, add actuals and review accuracy. |
| Excel | Export an editable workbook with formulas for the target, DCF cases and supported transaction and allocation models. |

**Try the example.** Keep the fictional market price of 18.00 and the Base case. The DCF produces 16.46 per share at 5% annual growth. Open **Reverse DCF & simulation** to see the 6.91% growth implied by the price. Run the simulation, then open **Investment thesis** to see the range incorporated into the draft.

[Model assumptions, limitations and export guide](RESEARCH.md)

## AI trade monitor

Choose **Research → AI trade monitor** or `ai.html`. On first open this page requests end-of-day data for a preset list of US-listed stocks and SPY from Market History. Automatic refresh runs when the page opens after six hours. Turn it off for offline use. No API key is required for the preset daily preview.

- Compare semiconductor, platform and infrastructure stocks. Select a past session to inspect that day’s flags and unusual price or volume moves.
- Import a CSV for a different basket, or choose **Load fictional sell-off** to test the signals offline. Use **Export signals** to keep the selected session’s calculations.
- Check annual capital spending against revenue and operating cash flow with saved SEC Company Facts files or the optional local server.

The indicators describe market stress. They do not predict a crash or recommend a trade. [Read the formulas, data requirements and limitations](AI.md).

## Learn finance

Choose **Research → Learn finance**. You can also open `learn.html` directly after extracting the ZIP.

- **Financial history** covers 12 events from the creation of the Bank of England in 1694 to Silicon Valley Bank in 2023. Each includes a historical account, a source, related terms and a separate illustrative question with an explanation.
- **Glossary** includes 60 terms across six topics. Search for a term or acronym such as P/E, WACC or IRR. Open a definition to see a worked example, related lessons and a link into the relevant tool.
- **Practice** offers five-question rounds by topic or across the whole glossary. Results link back to the definitions. The next round prioritizes terms you have yet to answer correctly.

For a short guided exercise, open the **2000** lesson, answer the price question and follow **Reverse DCF** to the calculator. Use the fictional example or a copy of your own model. Entering the calculator leaves existing inputs in place.

Lessons and quizzes work offline. Following an external reading link requires an internet connection. When browser storage is available, the page remembers your last history lesson and which questions you have answered correctly. Resetting progress leaves valuation, NVIDIA and earnings files and drafts untouched.

## Optional live SEC lookup

Set `SEC_USER_AGENT` to your name and real contact email before starting Node. Replace the example below in a POSIX shell.

```sh
SEC_USER_AGENT='Your Name analyst@example.com' npm start
```

The server sends this header only to the SEC. Open [the local SEC workspace](http://127.0.0.1:3000/valuation.html#filings), enter a ticker such as NVDA or a numeric CIK, and choose **Retrieve statements**. Stop the helper with Ctrl+C. The local server and the file you opened directly have separate browser storage. Use **Save model** to move between them.

For offline use, open **SEC filings** in the extracted toolkit and choose a saved [SEC Company Facts JSON file](https://data.sec.gov/api/xbrl/companyfacts/CIK0001045810.json). The importer supports selected annual US GAAP facts in USD. Review the mapping and all forward assumptions before drawing conclusions.

## Estimate next-quarter earnings

Choose **Earnings** in the navigation bar or open `earnings.html`. Select **Try NVIDIA** for a worked example, or upload CSV/TSV results for one company. Paste spreadsheet cells or use the PDF viewer to transcribe figures. Include Quarter and EPS or Net Income. Revenue is optional. Four consecutive quarters are required and eight unlock a historical error range.

Explore each measure, compare historical forecast errors with repeating the previous quarter, and download the results as CSV. [Read the import guide, formulas and NVIDIA data sources](EARNINGS.md).

## Run a valuation

1. Enter the target, currency, unit scale, period and source notes. Use the same scale for money and shares. For example, USD millions divided by millions of shares gives USD per share.
2. Compare **Bear**, **Base** and **Bull**. Each keeps its own forecast inputs and WACC settings. Starting revenue, bridge amounts, diluted shares and peer analysis belong to the same target across all cases.
3. Test a driver. The number below it estimates the change in the active case's value per share if only that input increases. Rates move by one percentage point, beta by 0.1, and amounts by one model unit. These individual changes do not sum to a scenario difference.
4. Review the enterprise or per-share heatmap. It varies WACC and terminal growth by up to two percentage points in each direction. The outline marks the active inputs. Invalid cells show a dash.
5. Enter normalized peer data, choose multiples, and check the target valuation against the DCF. Inspect the checks, especially missing inputs, case order and terminal value concentration.

### Cost of capital and cash flows

The calculator uses CAPM cost of equity = risk-free rate + levered beta × equity risk premium. WACC weights that rate by the market equity share and pre-tax debt cost × (1 − tax rate) by the market debt share. Input tax affects both EBIT taxes and the interest tax shield. Manual mode fixes the discount rate and disables the CAPM inputs. The market debt weight is independent of the bridge's debt amount.

Five annual forecasts use constant growth, margin and reinvestment ratios. EBIT already includes D&A. Unlevered cash flow equals EBIT less taxes on positive EBIT, plus D&A, less capex and the increase in operating working capital. The latter three inputs are percentages of each forecast year's revenue. A negative change in working capital releases cash.

Discount each flow at year-end. Terminal value at year five equals final FCF × (1 + perpetual growth) ÷ (WACC − perpetual growth). The model requires positive terminal FCF and positive WACC above growth. Terminal contributions above 80% trigger a review flag. That threshold is an illustrative convention.

### Common equity bridge

Start with enterprise value. Add excess cash and non-operating investments. Deduct debt, preferred equity, noncontrolling interests, incremental lease obligations and other claims. Enter each item as a positive amount and count it once. Align lease treatment with the operating cash flows. Divide by diluted shares to obtain equity value per share.

The standalone book balance check is independent of this bridge. It tests the accounting equation within 0.005 model units. A passing check does not establish that the inputs are correct.

### Comparable companies

Add up to 50 peers. Use the same reporting period and consistent accounting policies, particularly for lease expense, restructuring items and noncontrolling interests. Record the rationale, normalization and source for each peer.

- Peer EV equals market cap + debt + other net claims − cash. Other net claims may be negative for surplus investments.
- EV/EBITDA and price/earnings use positive numerators and denominators. Incomplete and excluded rows do not enter the statistics. A loss can disqualify P/E while EV/EBITDA remains usable.
- Each multiple has its own minimum, median, maximum and count. Even samples average the middle two. Outliers stay in the sample unless you deselect **Include**. Document that choice.
- Select a statistic or type a custom multiple for each method. Target EBITDA produces EV, which passes through the common equity bridge. Target earnings available to common shareholders produce common equity directly.

## Save, reopen and present

- **Save model** writes an editable JSON snapshot. **Load model** replaces the current inputs with a compatible snapshot. Use the same page that created it. Earnings Insights keeps raw uploads in memory. Its surprise tracker saves selected records separately. The valuation workspace and NVIDIA case each keep one separate browser draft when local storage is available. Browser settings, private sessions and local file paths may affect draft persistence. Keep a file for each version you need.
- **Export summary** on the main page creates a self-contained HTML report with charts, assumptions, scenarios, equity bridge, peer data, sources, checks, research results and thesis. Run the simulation first to include its distribution. Open it and print to PDF to share. Review any input flags first. A valid active DCF is required.
- **Download forecast CSV** exports the selected five-year forecast. The NVIDIA page exports all statement tables in a single CSV. CSV and HTML files are snapshots. Keep the JSON to reopen the model.

## NVIDIA · Q3 FY2027

Why did $65.29B of net income produce $48.25B of operating cash flow? Start with the reported earnings bridge, then try **10 more collection days**. In the example, that change ties up another $13.27B in Q4 receivables with no change in earnings.

- Combine nine months of reported results and a Q4 estimate to establish FY27, then forecast FY28–32.
- Change operating and financing assumptions to trace the impact on the income statement, balance sheet, cash flow statement and enterprise DCF.
- Inspect reconciliation checks and export the assumptions, statements, checks, valuation and source links in one CSV.

The [interactive model](nvidia.html) runs locally. GitHub displays the HTML source. See [NVIDIA.md](NVIDIA.md) for the source data, assumptions and limitations.

## Test

Run `npm test` with Node.js 18 or later. The market and news tests cover quote validation, provider fallback, caching, feed parsing, geographic matching, drawdown, volatility and beta. AI tests cover equal weighting, daily data, anomalies, replay and spending. Learning tests check lesson references, glossary search, calculator links and practice questions. Tests cover DCF benchmarks, capital weights, financing and equity adjustments, peer statistics, file compatibility, quarterly imports, rolling forecasts, NVIDIA statement reconciliation and scenario behaviour. Research tests cover reverse pricing, simulation reproducibility, transactions, health checks, allocation, earnings surprises, workbook structure and mocked SEC responses. They need no SEC credentials or internet connection.
