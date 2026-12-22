# Earnings Insights

Open `earnings.html` from the extracted toolkit or choose **Earnings Insights** on the home page. Select **Try NVIDIA** to see a worked example. Each estimate is a historical baseline for the next fiscal quarter. It does not incorporate current guidance, analyst estimates or news.

## Bring one company’s history

- Select one or several CSV or tab-separated files together. Each needs a header and the same metrics. New uploads replace the table. Check the company name, units and EPS basis when switching companies.
- In Excel or Google Sheets, copy the table including headers and choose **Paste a table**. Alternatively, export a CSV. Native workbook files are unsupported.
- For PDF releases, expand the report viewer. Open each local report, enter the three-month results and select **Add quarter**. Enter consecutive quarters in order. Preview availability depends on the browser. Figures are transcribed manually.
- Keep quarterly results on a consistent basis. Avoid cumulative year-to-date totals. Use split-adjusted EPS and keep GAAP and adjusted results separate. Do not mix currencies, units or companies. The importer reads the selected numeric fields and does not verify the company or accounting basis.

### Example format

```csv
Quarter,Revenue,Net Income,EPS
2025 Q1,1000,100,1.00
2025 Q2,1150,110,1.10
2025 Q3,1070,85,0.85
2025 Q4,1320,135,1.35
2026 Q1,1200,120,1.20
2026 Q2,1350,140,1.40
2026 Q3,1260,108,1.08
2026 Q4,1550,159,1.59
```

Quarter and at least one earnings measure (EPS or net income) are required. Drop columns you don't have. Each included column must be complete. Fiscal periods can be written as `2025 Q1`, `FY2025 Q1` or `Q1 2025`. Rows are sorted chronologically. Use a decimal point, quote amounts containing commas in CSV and use minus signs or parentheses for losses. Zero and negative EPS and earnings are valid. The app rejects duplicate quarters and gaps. The limit is 200 quarters and 1 MB of upload data.

Input history stays in page memory. Reloading clears the analysis. **Export forecast** saves a CSV with the assumptions, estimates, input values and backtest results. Retain the original source table to run the analysis again.

## Track earnings surprises

1. Calculate a forecast and choose the measure you want to follow. Supply the company name, units and EPS basis. Click **Save selected forecast to tracker**. You can also type an estimate and fiscal quarter directly into the tracker.
2. Enter a reported result in the Actual column, or calculate an updated series and select **Match uploaded actuals**. Matching requires the same company name, measure, units and fiscal quarter. It fills pending entries only. Verify splits and restatements yourself.
3. Review results for each company, measure and unit combination. A positive difference is a beat. Surprise percentage equals 100 × (actual − forecast) ÷ |forecast|. A zero forecast gives no percentage. MAE averages absolute differences, while bias averages signed differences. Pending rows do not affect either statistic.

The tracker holds up to 500 records and one estimate per matching key. Save and load its JSON separately from valuation snapshots. Browser storage can be cleared and saved records are editable. Treat the log as a personal record of your estimates. Clearing the quarterly editor does not erase the log.

## Estimate and evaluate

Each available metric uses the same fixed procedure independently. Absolute changes allow the model to handle losses, zero earnings and sign changes.

1. **Recent trend.** Add the median of the three most recent quarter-to-quarter changes to the latest observation.
2. **Seasonality.** Take the same fiscal quarter one year before the forecast period. Add the median of up to four most recent year-over-year changes. With exactly four observations, there is no year-over-year change available, so use the same quarter unchanged.
3. **Estimate.** Average those two projections. Floor revenue at zero. Neither earnings measure is constrained to stay positive. Independent forecasts can imply inconsistent margins or share counts.
4. **Rolling test.** Hold out one quarter at a time, forecasting it from only the preceding observations. Begin after four quarters of history and display up to eight recent tests. Compare mean absolute error (MAE) against a forecast that simply repeats the previous quarter. Smaller errors are better.
5. **Error range.** With at least four tests, show the point estimate plus and minus one MAE. Floor the lower revenue bound at zero. This interval has no assigned coverage probability and can miss abrupt business changes. No range is displayed when there are fewer than eight reported quarters.

## Worked example · NVIDIA

The built-in table covers FY2025 Q1 through FY2027 Q3. Amounts are USD millions except diluted EPS. The illustrative FY2027 Q4 estimate combines two EPS calculations.

| Component | Calculation | EPS |
|---|---|---:|
| Recent trend | Latest $2.70 plus median change of $0.24 | $2.94 |
| Seasonal trend | FY2026 Q4 $1.76 plus median annual change of $1.39 | $3.15 |
| Equal-weight estimate | Average of the two components | $3.045 |

Across the seven available historical tests, EPS MAE is about $0.24 versus $0.30 for repeating the previous quarter. The sample is small. The prior-year quarter and recent trend cannot account for the extra week in FY2027 Q4. Compare the independent revenue estimate of $121.05B with the $130B midpoint of management guidance in the [NVIDIA case study](NVIDIA.md). That gap is a reason to investigate assumptions before using a projection.

### Source map

NVIDIA’s earnings releases provide current and prior-year GAAP figures. The example uses the comparative columns for FY2025 and the detailed statement amounts for FY2027 Q3.

- FY2026 and comparative FY2025 results · [Q1](https://investor.nvidia.com/news/press-release-details/2025/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2026/) · [Q2](https://investor.nvidia.com/news/press-release-details/2025/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2026/) · [Q3](https://investor.nvidia.com/news/press-release-details/2025/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2026/) · [Q4](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Fourth-Quarter-and-Fiscal-2026/)
- FY2027 results · [Q1](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2027/) · [Q2](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2027/) · [Q3](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/)

Run `node test.js` for the full toolkit or `node earnings-test.js` for the import and forecast tests alone.
