# Finance Valuation Toolkit

A lightweight browser-based workbench for exploring corporate finance models. Open `index.html` in a modern browser; no installation, API key, server, or network connection is required. Inputs are fictional examples and reset on refresh. Forecasts can be downloaded as CSV.

## Included

- **Driver-based five-year forecast and DCF:** revenue, EBIT, cash taxes, D&A, capital expenditure, change in net working capital, unlevered free cash flow, enterprise value, equity bridge, implied value per diluted share, and WACC / terminal-growth sensitivity.
- **Trading multiples:** a single EV / EBITDA and P / E indication, with separate enterprise and equity bridges.
- **Balance sheet:** grouped asset and liability totals, equity, and an explicit accounting equation check.

## Conventions and limitations

Use one currency and consistent units for all amounts, including shares (for example, dollars in millions and shares in millions). Growth, margins, D&A, capex and working capital use the same assumptions in each of five years. D&A, capex and annual change in working capital are percentages of that year's revenue. Cash taxes equal the tax rate times positive EBIT; loss-year tax benefits are ignored. UFCF = EBIT − cash taxes + D&A − capex − change in NWC. Forecast FCF is discounted at year-end. Terminal value = year 5 UFCF × (1 + terminal growth) / (WACC − terminal growth), discounted five years. WACC must exceed terminal growth. Equity value = enterprise value + cash − debt; adjust manually for non-operating assets, leases, minority interests, preferred stock and other claims where appropriate. Negative FCF may yield negative terminal values and requires careful interpretation.

The multiples tool is not a peer selection or normalization engine. Negative EBITDA or net income is permitted mathematically but often makes conventional multiples unsuitable. The balance-sheet check is not an audit or an integrated three-statement forecast. No live company data, sources, historical filings, debt schedules, interest expense, deferred taxes, mid-year convention, or automatic WACC calculation are included. Verify inputs and accounting treatment independently before using outputs in decisions. This is an educational tool, not financial advice.

## Test

With Node.js installed, run `node test.js`. Tests cover a known DCF, balance-sheet reconciliation, valuation bridges and invalid terminal assumptions.
