# Finance Valuation Toolkit

[Read the NVIDIA case study](NVIDIA.md) · [Download the toolkit](https://github.com/shahrezaae-byte/finance-valuation-toolkit/archive/refs/heads/main.zip)

Unzip the project and open `index.html` in a browser. Select **NVIDIA · Three-statement case study** to explore the linked model, or use the standalone calculators below. No server, dependencies or API key required. Refreshing resets assumptions.

## NVIDIA · Q3 FY2027

Why did $65.29B of net income produce $48.25B of operating cash flow? Start with the reported earnings bridge, then try **10 more collection days**. In the example, that change ties up another $13.27B in Q4 receivables with no change in earnings.

- Combine nine months of reported results and a Q4 estimate to establish FY27, then forecast FY28–32.
- Change operating and financing assumptions to trace the impact on the income statement, balance sheet, cash flow statement and enterprise DCF.
- Inspect reconciliation checks and export the assumptions, statements, checks, valuation and source links in one CSV.

The [interactive model](nvidia.html) runs locally. GitHub displays the HTML source. See [NVIDIA.md](NVIDIA.md) for the source data, assumptions and limitations.

## Standalone calculators

The calculators on the home page use fictional examples. The forecast is downloadable as CSV.

- **Driver-based five-year forecast and DCF:** revenue, EBIT, cash taxes, D&A, capital expenditure, change in net working capital, unlevered free cash flow, enterprise value, equity bridge, implied value per diluted share, and WACC / terminal-growth sensitivity.
- **Trading multiples:** a single EV / EBITDA and P / E indication, with separate enterprise and equity bridges.
- **Balance sheet:** grouped asset and liability totals, equity, and an explicit accounting equation check.

## Standalone calculator conventions

Use one currency and consistent units for all amounts, including shares (for example, dollars in millions and shares in millions). Growth, margins, D&A, capex and working capital use the same assumptions in each of five years. D&A, capex and annual change in working capital are percentages of that year's revenue. Cash taxes equal the tax rate times positive EBIT; loss-year tax benefits are ignored. UFCF = EBIT − cash taxes + D&A − capex − change in NWC. Forecast FCF is discounted at year-end. Terminal value = year 5 UFCF × (1 + terminal growth) / (WACC − terminal growth), discounted five years. WACC must exceed terminal growth. Equity value = enterprise value + cash − debt; adjust manually for non-operating assets, leases, minority interests, preferred stock and other claims where appropriate. Negative FCF may yield negative terminal values and requires careful interpretation.

The multiples tool is not a peer selection or normalization engine. Negative EBITDA or net income is permitted mathematically but often makes conventional multiples unsuitable. The balance-sheet check is not an audit or an integrated three-statement forecast. No live company data, sources, historical filings, debt schedules, interest expense, deferred taxes, mid-year convention, or automatic WACC calculation are included. Verify inputs and accounting treatment independently before using outputs in decisions. This is an educational tool, not financial advice.

## Test

Run `node test.js` with Node.js 18 or later. This runs the original calculator tests plus the NVIDIA benchmarks, scenario checks, financing and accounting tests.
