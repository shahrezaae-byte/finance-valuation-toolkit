# AI trade monitor

[Toolkit](README.md) · [SEC setup](README.md#optional-live-sec-lookup) · [Learning centre](learn.html)

Open `ai.html` from the extracted toolkit. Use the group selector to compare parts of the AI supply chain. Choose **Review session** to investigate a past move, then **Latest session** to return. Exporting writes the selected session’s signals, assumptions and stock diagnostics to CSV.

## What it tracks

This is a small thematic watchlist selected for teaching. The companies have other lines of business. Their stock returns cannot isolate the effect of AI, and the groups do not represent the entire sector.

| Group | US-listed symbols | Exposure being observed |
| --- | --- | --- |
| Chips | NVDA, AMD, AVGO, TSM | Accelerators, networking silicon and chip manufacturing |
| Platforms | MSFT, AMZN, GOOGL, META | Large platforms investing in data centres and AI services |
| Infrastructure | ANET, VRT, ETN, DELL | Networking, cooling, power systems and servers |
| Comparison | SPY | Broad US large-cap prices. Some basket stocks are also in the benchmark. |

For each session, the basket earns the simple average of the selected stocks’ percentage price changes. The index compounds those daily returns, equivalent to equal weights reset daily without trading costs. Each segment uses its own equal weights. Both chart lines start at 100 on the first of 63 closes. The chart spans 62 return intervals. The 20-session return uses 21 closes. A positive gap versus SPY means the basket outperformed over those 20 intervals, even if both fell.

## How to interpret the alerts

These are editable research rules, chosen for illustration without statistical calibration. The flag count is a count of triggered rules with available inputs. Overlapping signals can all describe a single event. There is no estimated crash probability or buy/sell instruction. A large drawdown measures a loss that has already occurred. Unusual gains can produce anomalies too.

| Indicator | Default condition |
| --- | --- |
| Drawdown | Latest basket index is at least 10% below its highest close over the last 63 sessions. |
| Weak participation | At most 30% of selected stocks close above their own simple 50-session average, including the selected date. |
| Relative performance | The basket lags SPY by at least 5 percentage points over 20 sessions. |
| Volatility jump | Sample standard deviation of the last 10 daily basket returns is at least 1.8 times that of the preceding 40 returns. |
| Broad sell-off | At least 65% of stocks fall 2% or more in the session. |
| Heavy selling | At least 33% of stocks fall 1% or more on at least 1.5 times their preceding 20-session mean volume. |

Each company has two separate anomaly tests. Subtract the mean of the **previous** 20 daily returns from today’s return, then divide by their sample standard deviation. The default absolute z-score threshold is 2.5. Divide today’s volume by the **previous** 20 sessions’ average to get relative volume. The default alert starts at 2×. Both measures exclude today from their baselines. A zero or effectively zero standard deviation gives no usable standardized score. A stock can meet both tests but counts only once. Heavy selling is shown separately.

An unusual move can be a reaction to earnings, a split, an index rebalance, a short session or a data problem. Check company disclosures and compare peers before interpreting it. The replay uses current membership and current thresholds for the selected date and never uses later prices. It does not recreate historical index membership or historical data revisions. The first 62 sessions establish the rolling windows.

## Data and offline use

- The browser reads the [Market History daily preview](https://getmarkethistory.com/docs/quickstart) for the 13 preset tickers. It uses up to 100 raw regular-session closing prices and volumes per ticker. No API key or account is needed for this preview. The app limits a refresh to three concurrent requests and waits at least a minute between attempts. Availability and data latency depend on the provider. See the [dataset description](https://getmarkethistory.com/data/stocks/us/).
- Check the **Through** date. A window older than four calendar days gets a warning. A refresh runs when you open the page if enabled and the saved window is over six hours old. There is no background process. Failed or incomplete refreshes keep the previous view. The latest successful window, thresholds and preferences use local browser storage when available.
- Prices exclude dividends and the preset feed does not adjust for splits. A daily change of at least 40%, or a price ratio within 3% of a 3-for-2 split or its reverse, pauses affected readings for review. This heuristic can miss corporate actions and can flag genuine market moves. Verify the change or load a corrected history. When reviewing a warning, inspect earlier windows too.
- The CSV must contain four headers, in any order. Use `date,symbol,close,volume` with one observation per line. Dates are weekdays in YYYY-MM-DD format. Include SPY and 3–30 stocks, all with identical dates over 63–500 sessions. Use positive decimals without thousands separators, comparable split-adjusted prices and consistent volume units. File size is limited to 2 MB. Unknown symbols belong to Other. Groups appear when at least three of their names are present. Large date gaps and duplicate rows are rejected. A missing session common to every ticker may be undetectable, so verify exchange calendars.
- **Example CSV** generates a fictional sell-off with real ticker labels for teaching. The sequence uses synthetic weekdays and made-up prices. Local imports and the example turn off automatic refresh. **Refresh daily data** returns to the preset. Uploaded symbols and files are never sent to the provider.

## Capital spending

Use **Retrieve four SEC histories** with the local helper or open saved [SEC Company Facts](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) JSON files. The latest two comparable fiscal years are shown independently of the price replay. Confirm fiscal year-ends, reporting scope and the capex tags. See [the importer guide](RESEARCH.md#sec-data-and-controls).

For each issuer, compare annual growth in sales and cash capital spending. Capex divided by operating cash flow indicates the share of operating cash absorbed by investment. For this diagnostic, free cash flow margin equals (operating cash flow − capex) ÷ revenue. Its year-over-year change is in percentage points.

Review triggers include nonpositive operating cash flow, spending at or above positive operating cash flow, or rising capex that grows faster than sales while free cash flow margin falls. A change in the source capex tag is also flagged. These figures include company-wide investment and omit some economic costs such as financed equipment purchases. A mismatch can reflect the time required to build and fill new capacity. These checks do not measure AI profitability.

### Further reading

- [StockCharts on breadth above a moving average](https://chartschool.stockcharts.com/table-of-contents/market-indicators/percent-above-moving-average)
- [NIST on outliers and limitations of standardized scores](https://itl.nist.gov/div898/handbook/eda/section3/eda35h.htm)
- [State Street on SPY and its benchmark](https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-sp-500-etf-trust-spy)
- [Schwab on interpreting trading volume](https://www.schwab.com/learn/story/ways-volume-can-help-confirm-price-trends)
