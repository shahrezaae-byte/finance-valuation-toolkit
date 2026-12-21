# Finance Valuation Toolkit

[Download the toolkit](https://github.com/shahrezaae-byte/finance-valuation-toolkit/archive/refs/heads/main.zip) · [Read the NVIDIA case study](NVIDIA.md)

Extract the ZIP and open `index.html` in a modern browser. The toolkit runs locally with no server, API keys, or external libraries. The main workspace starts with fictional companies. The separate NVIDIA model uses reported data and illustrative projections.

## Estimate next-quarter earnings

Choose **Earnings Insights** from the home page or open `earnings.html`. Select **Try NVIDIA** for a worked example, or upload CSV/TSV results for one company. Paste spreadsheet cells or use the PDF viewer to transcribe figures. Include Quarter and EPS or Net Income. Revenue is optional. Four consecutive quarters are required and eight unlock a historical error range.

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

- **Save model** writes an editable JSON snapshot. **Load model** replaces the current inputs with a compatible snapshot. Use the same page that created it. Earnings Insights keeps uploaded results in memory only. The valuation workspace and NVIDIA case each keep one separate browser draft when local storage is available. Browser settings, private sessions and local file paths may affect draft persistence. Keep a file for each version you need.
- **Export summary** on the main page creates a self-contained HTML report with charts, assumptions, scenarios, equity bridge, peer data, sources and checks. Open it and print to PDF to share. Review any input flags first. A valid active DCF is required.
- **Download forecast CSV** exports the selected five-year forecast. The NVIDIA page exports all statement tables in a single CSV. CSV and HTML files are snapshots. Keep the JSON to reopen the model.

## NVIDIA · Q3 FY2027

Why did $65.29B of net income produce $48.25B of operating cash flow? Start with the reported earnings bridge, then try **10 more collection days**. In the example, that change ties up another $13.27B in Q4 receivables with no change in earnings.

- Combine nine months of reported results and a Q4 estimate to establish FY27, then forecast FY28–32.
- Change operating and financing assumptions to trace the impact on the income statement, balance sheet, cash flow statement and enterprise DCF.
- Inspect reconciliation checks and export the assumptions, statements, checks, valuation and source links in one CSV.

The [interactive model](nvidia.html) runs locally. GitHub displays the HTML source. See [NVIDIA.md](NVIDIA.md) for the source data, assumptions and limitations.

## Test

Run `node test.js` with Node.js 18 or later. Tests cover DCF benchmarks, capital weights, financing and equity adjustments, peer statistics, file compatibility, quarterly imports, rolling forecasts, NVIDIA statement reconciliation and scenario behaviour.
