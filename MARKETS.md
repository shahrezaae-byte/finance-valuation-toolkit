# Market data

The dashboard includes three years of daily observations for 40 instruments. Each series has its own `asOf` timestamp in UTC, sourced from Yahoo Finance’s regular-market quote time. The price of the newest candle may change before the session closes. Instruments can have different trading hours, delays and holidays.

## Coverage

| Dashboard symbol | Yahoo Finance symbol | Measurement |
|---|---|---|
| SPX, NDX, DJI | ^GSPC, ^NDX, ^DJI | S&P 500, Nasdaq-100 and Dow Jones Industrial Average in index points |
| US10Y | ^TNX | US 10-year Treasury yield in percent |
| GOLD, WTI | GC=F, CL=F | Gold and WTI crude futures in USD per troy ounce or barrel |
| VIX | ^VIX | Cboe Volatility Index in points |
| BTCUSD, EURUSD | BTC-USD, EURUSD=X | USD per bitcoin or euro |
| 20 US equities and 11 Select Sector SPDR ETFs | Same as the dashboard | USD per share |

Sector ETF price changes are proxies for sector performance. They exclude reinvested distributions and can differ from underlying index returns. Futures contracts roll over. A gap at a roll can reflect the difference between contracts. A cryptocurrency move relative to the last UTC daily close differs from a rolling 24-hour return.

## Data handling

`market-feed.js` reads an allowlist of Yahoo Finance v8 chart symbols. It keeps a rolling three-year window from the five-year daily series. It uses the provider’s OHLC series, excluding the dividend-adjusted close. Prices use two decimal places, with three for NDX and US10Y and six for EURUSD. The feed stores exchange-local dates in ascending order. The daily row format is `[date, open, high, low, close, volume]`. A zero volume may mean the provider has no volume figure. Volume definitions vary across instruments and venues.

Missing OHLC observations are skipped. If the prior trading session is missing while the latest one is quoting, the reader first looks for that completed session in the cache or snapshot. Otherwise, it combines the exchange-local hourly observations for that day with the provider’s published previous close. An optional `rollup` date identifies this bar. Its volume sums the available hourly figures, which can exclude closing-auction volume or differ from consolidated daily volume. If opening or closing prints lie outside the quoted high-low range, the candle envelope includes them. Check the underlying venue or licensed feed before relying on a quotation.

The server caches results in memory for five minutes per symbol, coalesces duplicate requests and staggers requests to the source. Each upstream request has a six-second timeout. Rate-limit responses pause all upstream requests for at least five minutes and honor a longer Retry-After. On a timeout or invalid response the reader returns the last successful series, or the bundled snapshot, with its original timestamp and `fallback: true`. A fresh response can still include delayed or partial data.

## Updating the bundled snapshot

Run these commands from the extracted toolkit. The first requires network access and replaces `data/markets.json` only after all symbols succeed. The second rebuilds the browser snapshots for offline use.

```sh
node market-feed.js
npm run snapshot
node market-test.js
```

On managed networks that require a proxy and system certificate trust, Node 24.5 or later supports `node --use-env-proxy --use-system-ca market-feed.js`. The same flags can be used with `server.js`. The tests use the bundled data and injected responses without network access.

[Yahoo Finance](https://finance.yahoo.com/) provides these observations through a public endpoint with no service guarantee. Review [Yahoo’s terms](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html) and exchange licensing requirements before distributing data or offering the tool commercially. Use an appropriately licensed source for production pricing, trading, audit or reporting workflows.

## Performance and risk

The selected visible interval defines the sample. The current candle can still change. All returns use the provider's closing price series. The US 10-year Treasury series is a yield, so the dashboard omits price-risk statistics for it.

* **Price return** divides the last price by the first, subtracts one and converts to percent.
* **Annualized volatility** uses the sample standard deviation of simple close-to-close percentage returns multiplied by the square root of 252 for trading-day series or 365 for Bitcoin. Missing observations and short samples can materially affect this estimate.
* **Maximum drawdown** is the minimum percentage change from the highest close reached so far within the window. The graph starts at zero and tracks those declines.
* **Beta** divides the sample covariance of instrument and S&P 500 returns by the sample variance of the index. It uses simple returns between consecutive shared dates. At least two matched returns and nonzero benchmark variance are necessary. Global series can have different closing times. This is historical price sensitivity, separate from the user-supplied beta in the cost of capital model.

## Quotes, alerts and exports

The Markets page loads a dated snapshot and requests daily bars from the server when connected. It checks again every five minutes while visible. An alert triggers once when a successfully retrieved latest price is at or beyond the configured level, including when a rule is created against an already refreshed price. Alerts are local to the browser. They do not run in the background or on saved fallback data. They are unsuitable for trade execution.

Chart CSV rows contain the original daily date, open, high, low, close and volume for the visible primary instrument. Sector tiles show 1, 5, 21 or 63-session percentage changes, with color saturation based on magnitude. Tile sizes are for layout. The US 10-year benchmark card reports the change in basis points. The watchlist's percentage-change column reports relative changes for every instrument.
