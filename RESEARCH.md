# Research and transaction models

[Return to the toolkit](README.md) · [Earnings and surprise tracking](EARNINGS.md)

Use the same units for all monetary amounts and share counts. Market price and EPS are per share. Enter percentages as percentage points in the browser. Specify the valuation date, price source, accounting basis and any adjustments in the notes. The opening example is fictional.

## Price expectations and uncertainty

**Reverse DCF** solves for the constant annual revenue growth over the five explicit forecast years that matches a user-entered price. It holds margins, taxes, reinvestment ratios, terminal growth, WACC and the entire equity bridge fixed. With positive cash margins the price increases with growth. A bisection search tests −99.99% through 500% and reports when the target falls outside the interval. The price check reprices the solved path. Many combinations of assumptions can support the same price.

**Monte Carlo** draws each of four assumptions once per valuation and keeps it constant across the forecast. The growth rate, EBIT margin, WACC and perpetual growth each follow independent symmetric triangular distributions. The center is the selected case, and each band is the maximum deviation in percentage points. A draw equals center + band × (U₁ − U₂) for two pseudorandom uniform numbers. Use a fixed integer seed to reproduce the same 10,000 paths after reopening the model.

The full range must allow positive terminal cash flow and positive WACC above perpetual growth. If a range fails, narrow it before running. Percentiles interpolate between adjacent sorted values. The histogram uses 20 equal-width bins, or one for identical outcomes. Each draw retains the raw equity-bridge result, including negative values. The frequency above price is conditional on the input distributions. It does not establish the probability of a profitable investment.

## Buyout and acquisition

**LBO.** Enter trailing EBITDA in Valuation → Comparable companies. Entry EV equals EBITDA × entry multiple. Opening debt equals EBITDA × leverage. Sponsor capital covers entry EV plus fees less opening debt on a cash-free, debt-free purchase.

- The selected case drives five years of EBIT, D&A, capex and working capital. The loan pays interest on its opening balance. Taxes apply to positive EBIT after interest.
- Cash available for repayment equals EBITDA less interest, taxes, capex and the increase in working capital. The sweep repays the lesser of outstanding principal and the selected fraction of positive available cash. Unused cash accumulates without interest. A deficit beyond retained cash suppresses returns.
- Exit EV equals fifth-year EBITDA × exit multiple. Proceeds equal exit EV plus retained cash less debt, floored at zero. Gross MOIC divides proceeds by initial sponsor capital. With no interim distributions the five-year IRR is MOIC raised to 1/5, less one.
- The model assumes one loan, no mandatory amortization, no refinancing and no additional sponsor funding. It excludes management incentive dilution, exit fees and tax-loss carryforwards.

**M&A.** The target purchase price is the market quote × (1 + premium) × diluted shares. Stock and borrowing percentages apply to the total equity purchase. Cash covers the remainder. Issued shares equal the stock component divided by the buyer quote.

The model adds buyer and target income, then adds pre-tax synergies less interest on new debt, foregone interest on cash and incremental amortization, all adjusted at the selected tax rate. Divide by buyer shares plus newly issued shares for pro forma EPS. A nonpositive starting EPS gives an absolute comparison only. Break-even synergies leave EPS unchanged. Existing target debt remains outstanding. This is a full-year illustration with no integration ramp, partial ownership or detailed purchase price allocation.

## Health and capital allocation

The scanner uses book balances from Valuation → Checks and the target earnings in Comparable companies. The opening thresholds of 1× current ratio and 3× net debt / EBITDA are editable examples. Interpret them in the context of industry, covenants and seasonality. Missing inputs or zero current liabilities can make ratios unavailable. Negative or zero EBITDA triggers a leverage review. Compare net income / revenue against the prior period on a consistent basis.

The allocation plan uses an independent cash budget. Dividends use opening shares. Buybacks retire shares at the entered price. Reinvestment contributes investment × incremental after-tax ROIC. Its annual economic contribution after the capital charge equals investment × (ROIC − WACC). Debt repayment saves after-tax interest and cannot exceed financial debt. Pro forma EPS incorporates incremental profits, interest saved and reduced shares. Effects start immediately and spare cash earns zero. The plan does not modify the forecast or equity bridge.

## SEC data and controls

Use [the startup instructions](README.md#optional-live-sec-lookup) or a saved Company Facts file. The [SEC API guide](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) describes Company Facts coverage and browser restrictions. The helper follows the [SEC access guidance](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data) and needs no API key.

- The helper binds to 127.0.0.1. Enter your name and contact email at startup or set the SEC_USER_AGENT environment variable before launch. The helper sends the header to the SEC. It does not save it in the model. The helper uses the SEC ticker directory and Company Facts endpoints. It caches the latest issuer for five minutes and spaces outbound requests at least 300 ms apart.
- The importer reads standard US GAAP tags reported in USD and diluted shares in shares. It accepts annual 10-K and 10-K/A observations. Flows must span 335–395 days and balance sheet values must be instantaneous. Each line uses the latest filing date for that period, including comparative revisions. Check the source table for mixed filing dates and inspect the original reports. These are selected standardized lines, with no custom extensions, quarterly YTD conversions or IFRS mapping.
- Amounts and shares are divided by one million. EBITDA approximates operating income plus D&A. If no combined D&A tag is available, depreciation plus intangible amortization is used when both are available. Broad current debt tags take priority. If only current maturities are available, the model adds short-term borrowing or commercial paper when disclosed. Review omissions, leases and possible double counting.
- Cash is initially reported cash and equivalents. Estimate the excess portion and review other investments and claims, which start at zero. The model uses weighted average diluted shares as a starting proxy. Replace them with an appropriate valuation-date count. Other book categories are residuals of the disclosed totals. Missing required facts remain blank. A balanced sheet tests arithmetic only.
- Applying data replaces the current draft after confirmation. Save a copy first. The importer clears example peers, reference price and transaction amounts. It seeds EBIT margin, D&A and capex from the latest year. Remaining forecast rates, multiples and thresholds are illustrative. Supply the missing items and update assumptions for each case.

## Reports and files

- **Investment thesis** produces an editable-input, rules-based draft with scenarios, implied expectations, model risks and operating milestones. Enter evidence and dated catalysts yourself. The downloadable text uses no external service.
- **Export summary** includes the research results and current simulation, if available. Use the browser print dialog for PDF. Run a new simulation after changing pricing assumptions.
- **Excel** creates an offline .xlsx workbook. Blue cells are editable. The Target tab feeds the scenario sheets. Buyout, Acquisition and Allocation link to the case active at export. Enter percentages in Excel percentage format. The Summary lists omitted sheets for incomplete inputs. After edits, check assumptions and formula errors. Simulations, peer screens, the separate NVIDIA model and the earnings log remain in their own workflows.
- **Save model** stores assumptions and thesis notes in JSON. Earlier valuation snapshots open with blank company-specific research amounts. The simulation seed is saved, while the 10,000 paths can be regenerated or downloaded as CSV. Saved tracker files are separate. Source JSON files are never embedded in the model.
