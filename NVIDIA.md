# NVIDIA | How quickly do earnings turn into cash?

**Q3 FY2027 · Quarter ended October 25, 2026 · Analysis dated December 21, 2026**

NVIDIA generated $48.25B of operating cash flow on $65.29B of net income. The main difference was timing. Receivables and inventory together absorbed $26.20B. A useful question for the next earnings release is whether collections keep pace with sales as the business grows.

[Download the project](https://github.com/shahrezaae-byte/finance-valuation-toolkit/archive/refs/heads/main.zip), extract the files and open `nvidia.html`. Select **10 more collection days**, then compare receivables, operating cash flow and earnings in Q4. The **Checks** tab shows the accounting differences for each column.

## 1. Read the quarter

NVIDIA reported $115.84B of revenue, up 103% year over year. Data Center supplied about 93% of that total. Gross margin was 74.8%. The following bridge uses the three-month column of the [earnings release][release]. Amounts are USD millions.

| Q3 cash bridge | Cash impact |
|---|---:|
| GAAP net income | 65,287 |
| Stock compensation and D&A | +3,342 |
| Deferred taxes, derivatives, equity gains and other | −782 |
| Receivables | −18,052 |
| Inventory | −8,148 |
| Other operating assets | −1,366 |
| Payables | +4,424 |
| Other current and long-term liabilities | +3,548 |
| **Cash from operations** | **48,253** |

Cash conversion was **73.9%**. Receivables can grow simply because sales are growing. An increase alone does not establish that customers are paying late. Compare collection days over time and watch inventory in relation to cost of revenue. NVIDIA also discusses manufacturing commitments and inventory provisions in the [10-Q][filing].

## 2. Estimate the missing quarter

The model starts with the nine months ended October 25, 2026. The quarter above is already included in those figures. Q4 has an extra week. NVIDIA guided to $130B of sales, plus or minus 3%, a GAAP gross margin of 71–72% and about $11B of operating expenses. It assumed no Data Center compute revenue from China in the outlook.

At the midpoints, Q4 operating profit is $130B × 71.5% − $11B = **$81.95B**. Adding Q4 to the reported nine months yields FY27E revenue of **$423.681B** and operating income of **$276.741B**. Closing balance sheet amounts carry over once. The model applies a 17% rate to positive forecast pretax income using the midpoint of the company's 16–18% full-year outlook excluding discrete items as an approximation.

## 3. Stress the assumptions

These scenarios are independent illustrations. The two stresses change the indicated drivers in Q4 and all subsequent years. Values are USD billions.

| Scenario | Q4E net profit | Q4E operating cash | Q4E closing cash | FY27-end enterprise DCF |
|---|---:|---:|---:|---:|
| Base | 67.66 | 64.49 | 61.97 | 5,020.44 |
| Collections take 74 days instead of 64 | 67.66 | 51.23 | 48.70 | 5,002.83 |
| Gross margin falls 3 percentage points | 64.42 | 58.95 | 57.72 | 4,759.87 |

**Collections.** At $130B of revenue over 98 days, ten extra days tie up $13.27B in receivables. The effect on cash happens as the balance builds. Later periods reflect only the incremental movement.

**Margins.** A three-point decline reduces Q4 gross profit by $3.90B. The effect on operating cash is larger because higher costs also increase the funding required for inventory net of supplier credit. The sustained hit to operating margins matters more to this DCF than the collection delay.

**Valuation sensitivity.** The base case attributes about 75% of enterprise value to cash flows beyond FY32. Raising the illustrative WACC from 10% to 11%, holding other inputs constant, reduces enterprise value to $4,367.93B. The terminal assumptions deserve particular scrutiny. This is a forward enterprise valuation at the end of FY27. It excludes the Q4 stub and does not estimate a current share price.

## 4. Reproduce the model

| Driver | Default and rationale |
|---|---|
| Growth | FY28 starts at 25%, fading by five percentage points each year to 5%. This tests deceleration after the high-growth quarter. FY28 compares with an extra-week FY27 without calendar normalization. |
| Profitability | FY28–32 gross margin is 71% and operating expenses are 9% of sales, approximating the Q4 outlook with modest cost pressure. |
| Working capital | Ending receivables use 64 days of sales. Inventory and payables use 124 and 66 days of cost of revenue. These approximate Q3 closing balances divided by Q3 flows times 91 days. The model uses 98 days for Q4 and 365 for each forecast year. |
| Long-lived assets | Combined net PP&E and intangibles grow by purchases of 3.5% of revenue, between the nine-month and Q3 purchase ratios. Annual D&A is 22% of opening net assets, close to annualized Q3 D&A relative to closing assets. |
| Financing | Interest uses 5% of average carrying debt, near annualized Q3 interest divided by closing debt. Net borrowing defaults to zero, assuming refinancing. Q4 borrowing is fixed at zero. D&A and interest are prorated for the stub. |
| Equity | Stock compensation at 2% of revenue approximates the nine-month ratio. Dividends and buybacks use 10% and 30% of positive earnings as stylized distribution policies. |
| DCF | The 10% WACC and 3% perpetual growth are sensitivity inputs, independent of market quotes. Discount each FY28–32 cash flow at year-end and add FY32 cash flow × (1 + growth) ÷ (WACC − growth) discounted five years. |

### Statement links and limits

- Forecast margins already include D&A and stock compensation. Interest expense reduces pretax income. No interest income, investment revaluations, tax loss carryforwards or new acquisitions are modelled.
- Operating cash starts with earnings, adds back D&A and stock compensation, subtracts increases in receivables and inventory and adds increases in payables. Investing cash funds asset purchases. Financing cash captures borrowings, dividends and repurchases. Closing cash feeds the balance sheet.
- Retained earnings accumulate profit less distributions, with all forecast buybacks charged to retained earnings for simplicity. Other equity increases by stock compensation. The model ignores share count changes, additional tax withholding and new OCI.
- Securities, prepaid assets, other long-term assets, accruals and other long-term liabilities stay at their October balances. Cash can accumulate substantially. Negative cash flags a funding need. No balancing plug is used.
- Unlevered free cash flow starts from after-tax operating profit, adds D&A, subtracts capex and reflects working capital changes. Stock compensation remains an expense to reflect dilution economically. Financing flows do not enter the DCF.
- The interface rounds to millions. Checks use unrounded figures and a $0.005M absolute tolerance. The three forecast roll-forward checks apply to the Q4 stub and each subsequent annual step. The FY27 composite includes historical movements outside the simplified forecast schedules.

### Sources and mapping

1. [NVIDIA earnings release, November 17, 2026][release]. Q3 summary, outlook, income statement and cash flows. The three-month column supplies the opening case narrative. The nine-month column supplies the historical income and cash flow data in [nvda.js](nvda.js).
2. [NVIDIA Form 10-Q, October 25, 2026][filing]. Part I, Item 1 contains the closing balance sheet and statement of cash flows. The other income breakdown separates $728M of nine-month interest expense from $25,636M of net other income. Item 2 covers liquidity and supply commitments.

The historical balance sheet combines both marketable securities categories, combines PP&E with intangibles and groups remaining long-term assets separately. Other equity includes common stock, paid-in capital and accumulated comprehensive loss. Historical operating balance changes include all six reported changes, net of acquisitions. Other investing flows include securities and acquisitions. Other financing captures employee plans, Groq, asset principal payments and other items. All monetary inputs in the code are in USD millions.

[release]: https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/
[filing]: https://www.sec.gov/Archives/edgar/data/1045810/000104581026000101/nvda-20261025.htm
