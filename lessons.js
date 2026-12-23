// Historical summaries and links are separate from the illustrative exercises.
const Lessons=(()=>{
  'use strict';
  const fed='https://www.federalreservehistory.org/essays/';
  const bank='https://www.bankofcanada.ca/';
  const events=[
    {
      year:1694, title:'The Bank of England', place:'England', heading:'Who owned the loan?',
      story:'King William III needed money to finance war with France. Subscribers supplied £1.2 million and received shares in a new company, the Bank of England. The bank lent the funds to the government. It received its royal charter on 27 July 1694.',
      takeaway:'Follow the claim through both balance sheets. The government owed the bank money. The people who funded the bank owned shares in it. A lender to a government and a shareholder in that lender face different risks.',
      source:['Bank of England Museum','https://www.bankofengland.co.uk/museum/online-collections/blog/why-was-the-bank-of-england-founded'],
      terms:['asset','liability','equity'],
      question:'A bank lends a government £100. How does the bank record its right to repayment?',
      options:['As a liability','As an asset','As immediate profit'],answer:1,
      why:'The bank exchanges cash for a loan receivable. The government records a liability. Lending the principal creates no immediate profit.'
    },
    {
      year:1907,title:'The Panic of 1907',place:'United States',heading:'Can a profitable institution run out of cash?',
      story:'In New York, depositors rushed to withdraw money from trust companies. Many trusts had limited access to the support network available to clearinghouse banks. The panic helped build support for the reforms that led to the Federal Reserve.',
      takeaway:'A loan due next year can be valuable and still be little help with a withdrawal due today. Compare the timing of cash inflows with the dates when obligations come due.',
      source:['Federal Reserve History',fed+'panic-of-1907'],terms:['bank-run','liquidity','solvency'],
      question:'A trust holds $12 in cash and $88 in loans due next year. Customers request $20 today. Without borrowing or selling loans, how much cash is missing?',
      options:['$0','$12','$8'],answer:2,
      why:'The immediate gap is $20 − $12 = $8. Loan quality and the full liability balance would be needed to judge solvency.'
    },
    {
      year:1929,title:'The Wall Street crash',place:'United States',heading:'What happens to borrowed money when stocks fall?',
      story:'After a long run-up in share prices, the Dow Jones Industrial Average fell almost 13% on October 28 and close to 12% the following day. Many investors had borrowed to buy shares, a practice known as buying on margin.',
      takeaway:'Debt magnifies the percentage change in the owner’s stake. The value of the assets can fall while the lender’s claim stays fixed. The same principle matters when assessing the debt used to buy a company.',
      source:['Federal Reserve History',fed+'stock-market-crash-of-1929'],terms:['leverage','equity','lbo'],
      question:'You buy $100 of stock with $40 of your own money and $60 of debt. The stock falls to $80. Ignoring fees and interest, what percentage of your equity is gone?',
      options:['50%','20%','80%'],answer:0,
      why:'Equity falls from $40 to $80 − $60 = $20. A $20 loss on $40 of starting equity is 50%.'
    },
    {
      year:1935,title:'The Bank of Canada opens',place:'Canada',heading:'How does a central bank reach a business?',
      story:'The Bank of Canada began operating in 1935. Originally privately owned, it became a federal Crown corporation in 1938. Its responsibilities include monetary policy and issuing bank notes.',
      takeaway:'Today, changes in the policy rate can affect the interest rates banks charge their clients. A business with floating-rate debt may see interest expense change sooner than one that locked in a fixed rate.',
      source:['Bank of Canada',bank+'about/'],extra:['How the policy rate works',bank+'2025/06/understanding-policy-interest-rate/'],
      terms:['central-bank','policy-rate','basis-point'],
      question:'A company’s floating rate resets from 5% to 6% on a constant $1 million loan. What is the extra interest for one full year?',
      options:['$1,000','$10,000','$60,000'],answer:1,
      why:'The rate rose by one percentage point, or 100 basis points. $1,000,000 × 0.01 = $10,000 in additional interest.'
    },
    {
      year:1944,title:'Bretton Woods',place:'International',heading:'Why does the currency of a contract matter?',
      story:'Delegates from 44 countries met in New Hampshire to design a postwar monetary system. Its exchange rates were tied to the US dollar but could be adjusted. The US pledged to convert dollars held by foreign monetary authorities into gold at a fixed rate. US gold convertibility ended in 1971.',
      takeaway:'A business can sell the same number of products at the same local price and report different revenue when it translates sales into another currency. Check which currency a forecast uses.',
      source:['Federal Reserve History',fed+'bretton-woods-created'],terms:['fx','revenue','hedge'],
      question:'A Canadian importer owes US$100. The rate moves from C$1.30 to C$1.40 per US dollar. How much more will the invoice cost without a hedge?',
      options:['C$140','C$0','C$10'],answer:2,
      why:'The invoice rises from C$130 to C$140, a C$10 increase. The US dollar invoice stays the same.'
    },
    {
      year:1973,title:'The oil shock',place:'Global markets',heading:'How does a supply shock reach the income statement?',
      story:'An embargo by Arab oil producers against the United States and production cuts disrupted supply. Oil prices rose from about $2.90 a barrel before the embargo to $11.65 in January 1974.',
      takeaway:'Higher fuel costs squeeze a transport company’s operating margin unless it can raise prices, use less fuel or cut other costs. Test how a thinner margin affects the cash flows available to investors.',
      source:['Federal Reserve History',fed+'oil-shock-of-1973-74'],terms:['ebit','margin','inflation'],
      question:'A carrier earns $100 of revenue and $15 of operating profit. Fuel costs rise by $6, with sales and all other costs unchanged. What is the new operating margin?',
      options:['9%','15%','21%'],answer:0,
      why:'Operating profit falls to $9. Dividing $9 by $100 of revenue gives a 9% margin, down six percentage points.'
    },
    {
      year:1987,title:'Black Monday',place:'Global markets',heading:'How much of a rebound erases a loss?',
      story:'On October 19, the Dow Jones Industrial Average fell 22.6% in a single session. Strategies known as portfolio insurance added selling pressure as prices fell. Differences in settlement rules across markets also complicated trading.',
      takeaway:'A loss leaves a smaller base from which to recover. Averaging percentage changes can hide what happened to an investor’s money. Compound the changes instead.',
      source:['Federal Reserve History',fed+'stock-market-crash-of-1987'],terms:['drawdown','compounding','volatility'],
      question:'An index drops from 100 to 80. What gain brings it back to 100?',
      options:['20%','25%','40%'],answer:1,
      why:'It needs 20 points on a base of 80. That is 20 ÷ 80 = 25%. A 20% rebound would only bring it to 96.'
    },
    {
      year:1991,title:'Canada targets inflation',place:'Canada',heading:'Did purchasing power actually grow?',
      story:'The Bank of Canada and the federal government introduced inflation targets in 1991. The framework evolved to aim for 2% inflation over the medium term, at the midpoint of a 1% to 3% range.',
      takeaway:'A higher dollar balance can buy fewer goods if prices rise even faster. Match cash flows and discount rates consistently. Cash flows that include inflation need a nominal discount rate.',
      source:['Bank of Canada',bank+'rates/indicators/key-variables/inflation-control-target/'],terms:['inflation','real-return','discount-rate'],
      question:'Savings grow by 5% while prices rise by 3%. What is the real return, before taxes?',
      options:['5.00%','8.00%','About 1.94%'],answer:2,
      why:'Divide the balance growth factor by the price growth factor. 1.05 ÷ 1.03 − 1 ≈ 1.94%. Subtracting the rates gives a rough estimate.'
    },
    {
      year:2000,title:'The dot-com bust',place:'United States',heading:'How much growth does a price assume?',
      story:'Technology shares helped drive a surge in the Nasdaq in the late 1990s. The dot-com expansion stalled in 2000. High-tech manufacturers also saw growth in sales and profits slow.',
      takeaway:'Rapid sales growth can coexist with an expensive share price. A reverse DCF helps test what a quoted price requires the business to deliver. Compare that implied growth with the company’s margins and reinvestment needs.',
      source:['Federal Reserve Bank of San Francisco','https://www.frbsf.org/research-and-insights/publications/doctor-econ/2001/02/bull-bear-market-dow-jones/'],
      terms:['reverse-dcf','fcf','terminal-value'],
      question:'A model has positive cash margins. If you raise only the market price, what happens to the five-year growth rate required to justify it?',
      options:['It rises','It falls','It stays fixed'],answer:0,
      why:'With the discount rate and cash margins fixed, a higher price requires higher projected cash flows. The reverse DCF solves for the sales growth that generates them.'
    },
    {
      year:2008,title:'The mortgage crisis',place:'United States',heading:'Who carries the loss when loans go bad?',
      story:'The expansion of mortgage lending to riskier borrowers helped fuel the housing boom. As home prices dropped and borrowers struggled to repay, losses spread to institutions holding mortgages and securities backed by those loans.',
      takeaway:'Equity absorbs asset losses before senior lenders take losses. A small decline in asset values can consume a large share of a highly leveraged institution’s equity.',
      source:['Federal Reserve History',fed+'subprime-mortgage-crisis'],terms:['securitization','credit-risk','leverage'],
      question:'A lender has $100 in assets and $95 in liabilities. It writes down loans by $4. With liabilities unchanged, how much equity remains?',
      options:['$4','$1','$5'],answer:1,
      why:'Assets fall to $96. Subtract $95 of liabilities to leave $1. The original $5 equity cushion lost 80%.'
    },
    {
      year:2020,title:'Canada adds market liquidity',place:'Canada',heading:'What if a business needs cash before a bond matures?',
      story:'On March 12, the Bank of Canada announced that it would broaden government bond buybacks and expand term repo operations. The measures aimed to keep markets functioning and help market participants obtain funding.',
      takeaway:'A bond’s promised payment at maturity and the cash available from selling it today can differ. In a repo, the seller receives cash and agrees to buy the security back later. This can provide temporary funding.',
      source:['Bank of Canada',bank+'2020/03/expansion-bond-buyback-term-repo/'],terms:['repo','bond','liquidity'],
      question:'A dealer receives $990 today and agrees to repurchase the same bond next week for $992. Ignoring fees, what is its funding cost for the week?',
      options:['$992','$990','$2'],answer:2,
      why:'The cash repaid exceeds the cash received by $2. That is the cost for the week before annualizing it.'
    },
    {
      year:2023,title:'Silicon Valley Bank',place:'United States',heading:'What happens when depositors want their cash back?',
      story:'Silicon Valley Bank had invested heavily in securities while rates were low. Higher rates reduced the market value of those holdings. On March 9, customers requested roughly $42 billion in withdrawals. The bank failed the next day.',
      takeaway:'Even a bond that pays in full at maturity can sell at a loss today. A bank that needs cash quickly may have to realize those losses. Study asset maturities and the stability of deposits together.',
      source:['Federal Reserve Office of Inspector General · PDF','https://oig.federalreserve.gov/reports/board-material-loss-review-silicon-valley-bank-sep2023.pdf'],
      terms:['duration','yield','bank-run'],
      question:'A bond has a modified duration of five years. If its yield rises by one percentage point, approximately how does its price change?',
      options:['Down 5%','Up 5%','Down 1%'],answer:0,
      why:'The first-order estimate is −5 × 0.01 = −5%. It ignores curvature in the price–yield relationship, so it is only an approximation.'
    }
  ];
  // Each topic supplies a further reading link and a default location in the toolkit.
  const topics={
    statements:['Financial statements','nvidia.html#statements','NVIDIA statements','SEC guide to financial statements','https://www.sec.gov/investor/pubs/begfinstmtguide.htm'],
    valuation:['Valuation','valuation.html#forecast','Five-year DCF','NYU Stern · Valuation exercises','https://pages.stern.nyu.edu/~adamodar/New_Home_Page/problems/dcfprob.htm'],
    markets:['Money & markets','valuation.html#capital','Cost of capital','Bank of Canada · Policy rates',bank+'2025/06/understanding-policy-interest-rate/'],
    risk:['Risk & credit','valuation.html#health','Financial health','Investor.gov · Bond prices and interest rates','https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-86'],
    deals:['Deals & capital','valuation.html#lbo','Buyout model','CFI · Buyout modelling','https://corporatefinanceinstitute.com/resources/financial-modeling/lbo-model/'],
    earnings:['Earnings & ratios','earnings.html','Earnings Insights','SEC guide to financial statements','https://www.sec.gov/investor/pubs/begfinstmtguide.htm']
  };
  const terms=[];
  function group(topic,rows) {
    for (const [id,name,definition,example,tool,label] of rows)
      terms.push({id,name,topic,definition,example,tool:tool||topics[topic][1],label:label||topics[topic][2]});
  }
  group('statements',[
    ['asset','Asset','A resource a business controls that can provide a future economic benefit.','Goods ready for sale are inventory. Cash owed by a customer is a receivable. Both are assets.'],
    ['liability','Liability','A present obligation to transfer cash, goods or services to another party.','A delivery of supplies on credit creates an amount owed to the supplier.'],
    ['equity','Book equity','The residual accounting interest in a business after subtracting liabilities from assets.','Assets of $150 less liabilities of $90 leave $60 of book equity. Its market value may differ.'],
    ['balance-sheet','Balance sheet','A snapshot of assets, liabilities and owners’ equity at a particular date.','A December 31 balance sheet shows what the business held and owed at year-end. Assets must equal liabilities plus equity.','valuation.html#checks','Balance sheet check'],
    ['income-statement','Income statement','A report of revenue, expenses and profit or loss over a period.','Sales of $500 less total expenses of $450 give a $50 profit for the quarter.'],
    ['cash-flow','Cash flow statement','A report of cash movements from operating, investing and financing activities over a period.','Collecting an invoice is an operating inflow. Buying machinery is generally an investing outflow.'],
    ['revenue','Revenue','Income earned from ordinary business activities before deducting expenses.','A store sells 50 items at $10 each. Before returns or discounts, sales are $500.'],
    ['nwc','Net working capital (NWC)','Current assets less current liabilities. An operating version typically excludes cash and financing debt.','An extra $8 of inventory financed by $3 more supplier credit ties up $5 in operating working capital.','valuation.html#forecast','Forecast drivers'],
    ['capex','Capital expenditure (Capex)','Money invested in long-lived assets that support future operations.','A $40 machine purchase uses cash today. Its expense generally reaches earnings over its useful life.'],
    ['da','Depreciation and amortization (D&A)','The allocation of a long-lived asset’s cost over the periods it benefits.','A $50 machine with no residual value depreciated evenly over five years creates $10 of expense each year.']
  ]);
  group('valuation',[
    ['dcf','Discounted cash flow (DCF)','An estimate of value today obtained by discounting expected future cash flows.','A single $110 payment in one year is worth $100 today at a 10% discount rate.'],
    ['fcf','Free cash flow (FCF)','Cash remaining after reinvestment. This toolkit forecasts unlevered cash flow available to debt and equity investors.','After-tax operating profit of $80 plus $10 D&A, less $15 capex and $5 more working capital, leaves $70.'],
    ['discount-rate','Discount rate','The required return used to translate future cash flows into present value.','The same $110 in one year is worth $100 at 10% and about $91.67 at 20%.','valuation.html#capital','Cost of capital'],
    ['wacc','Weighted average cost of capital (WACC)','A blend of required equity returns and after-tax debt costs, weighted by market financing shares.','With 80% equity at 10% and 20% debt at 5% after tax, WACC is 0.8 × 10% + 0.2 × 5% = 9%.','valuation.html#capital','WACC calculator'],
    ['terminal-value','Terminal value','The value at the end of a forecast period of all the cash flows that follow it.','If next year’s free cash flow is $8, WACC is 10% and perpetual growth is 2%, terminal value is $8 ÷ 0.08 = $100. Discount it back to today.'],
    ['ev','Enterprise value (EV)','The value of business operations attributable to all capital providers.','With $120 of market equity, $40 debt, $10 excess cash and no other claims, EV is $150.','valuation.html#bridge','Equity bridge'],
    ['market-cap','Market capitalization','The market value of a company’s outstanding common shares.','Two million shares trading at $15 each give a market capitalization of $30 million.','valuation.html#peers','Comparable companies'],
    ['reverse-dcf','Reverse DCF','A calculation that starts from a market price and solves for a forecast assumption consistent with that price.','Hold cash margins and WACC fixed. In the toolkit’s Base example, a price of $18 implies about 6.91% annual sales growth.','valuation.html#reverse','Reverse DCF'],
    ['multiple','Valuation multiple','A price or company value expressed as a ratio to a financial measure.','A peer with EV of $500 and EBITDA of $50 trades at 10× EV/EBITDA. Check that the peers use comparable accounting.','valuation.html#peers','Comparable companies'],
    ['simulation','Monte Carlo simulation','Repeated model calculations using sampled inputs to explore a range of outcomes.','If 600 of 1,000 simulated values exceed $20, the model frequency is 60%. Different input distributions can change that result.','valuation.html#simulation','Run a simulation']
  ]);
  group('markets',[
    ['central-bank','Central bank','An institution responsible for monetary policy and other functions supporting the financial system.','The Bank of Canada sets a target for the overnight rate and issues Canadian bank notes.'],
    ['policy-rate','Policy interest rate','A short-term rate a central bank sets or targets to influence financial conditions.','A policy rate change can affect variable loan rates. The timing depends on the loan agreement.'],
    ['basis-point','Basis point (bp)','One hundredth of a percentage point. Finance professionals use it to quote small rate changes.','From 4.00% to 4.25% is 25 basis points, often written 25 bps.'],
    ['inflation','Inflation','The rate at which the general price level increases over time.','A consumer price index rising from 120 to 126 indicates 5% inflation over that interval.'],
    ['real-return','Real return','The change in purchasing power after adjusting a nominal investment return for inflation.','A 10% nominal gain with 5% inflation gives 1.10 ÷ 1.05 − 1, about 4.76%.'],
    ['fx','Exchange rate (FX)','The price of one currency in units of another.','At C$1.35 per US dollar, a US$200 payment costs C$270 before fees.'],
    ['bond','Bond','A tradable debt obligation specifying payments the issuer promises to the holder.','A $1,000 bond with a 4% annual coupon pays $40 per year and normally returns face value at maturity.'],
    ['yield','Bond yield','A return measure that relates a bond’s cash flows to its market price. Different yield measures include different payments.','An annual coupon of $40 divided by a price of $800 gives a 5% current yield. Yield to maturity also accounts for repayment at maturity.'],
    ['compounding','Compounding','Growth that applies to both the original principal and accumulated returns.','Starting at $100, two years at 10% give $100 × 1.10 × 1.10 = $121.'],
    ['repo','Repurchase agreement (repo)','Short-term financing through a sale of securities with an agreement to buy them back later.','A dealer receives $100 and pays $100.10 to buy back its securities. The funding cost is $0.10 for that period.']
  ]);
  group('risk',[
    ['liquidity','Liquidity','The ability to meet near-term cash needs, or to trade an asset promptly without moving its price much.','A factory may be valuable but difficult to sell quickly enough to meet Friday’s payroll.'],
    ['solvency','Solvency','The ability to cover financial obligations over the longer term.','A company with $120 of debt against assets realistically worth $80 faces a solvency problem even if it can pay this week’s bills.'],
    ['leverage','Financial leverage','Using debt to finance assets, which can magnify gains and losses for equity owners.','Buying $100 of assets with $25 of equity and $75 debt means a $10 asset loss consumes 40% of equity.','valuation.html#lbo','Buyout model'],
    ['bank-run','Bank run','A rush by depositors to withdraw cash because they fear their bank may be unable to pay them.','Withdrawals can arrive faster than a bank can sell assets or raise new funding.'],
    ['credit-risk','Credit risk','The possibility that a borrower will fail to pay an obligation as promised.','A lender owed $100 that recovers $65 after default loses $35 before costs.'],
    ['securitization','Securitization','Pooling loans or other receivables and issuing securities backed by their cash flows.','Borrowers make mortgage payments. A pool distributes cash to investors according to a payment priority.'],
    ['duration','Modified duration','An approximate measure of how sensitive a bond’s price is to a small change in its yield.','With modified duration of four years, a 0.5 percentage point yield rise implies roughly a 2% price decline.'],
    ['drawdown','Drawdown','The percentage decline from an earlier peak to a lower value.','A portfolio falls from a peak of $200 to $150. Its drawdown is 25%.','valuation.html#simulation','Scenario distribution'],
    ['volatility','Volatility','The extent to which returns fluctuate, often measured by their standard deviation over a specified interval.','Daily returns of +4% and −4% fluctuate more than +1% and −1%, even though both pairs average zero.','valuation.html#simulation','Scenario distribution'],
    ['hedge','Hedge','A position or agreement designed to reduce exposure to a specific risk.','An importer can agree today on a future exchange rate to make an upcoming invoice cost more predictable.']
  ]);
  group('deals',[
    ['lbo','Leveraged buyout (LBO)','An acquisition funded with substantial borrowing, usually relying on the acquired business to service that debt.','A sponsor contributes $40 and borrows $60 to buy operations for $100 before fees.'],
    ['moic','Multiple on invested capital (MOIC)','Total proceeds plus residual value divided by invested capital, with no adjustment for time.','An investor contributes $25 and receives $60 at exit with no other distributions. MOIC is 2.4×.'],
    ['irr','Internal rate of return (IRR)','The discount rate at which the net present value of a series of cash flows equals zero.','Invest $100 and receive $121 two years later with no interim payments. The annual IRR is 10%.'],
    ['sweep','Cash sweep','A requirement to direct a specified portion of available cash flow toward debt repayment.','A 75% sweep on $20 of available cash pays down $15 if at least that much principal is outstanding.'],
    ['ma','Mergers and acquisitions (M&A)','Transactions that combine businesses or transfer ownership of one business to another.','A buyer pays $60 in cash and issues $40 of its own shares to purchase a target for $100.','valuation.html#merger','Acquisition model'],
    ['accretion','EPS accretion and dilution','The increase or decrease in the buyer’s earnings per share caused by a transaction.','A deal that raises EPS from $2.00 to $2.10 is 5% accretive. Assess the purchase price and risk separately.','valuation.html#merger','Acquisition model'],
    ['synergy','Synergy','An additional benefit that combining businesses could generate beyond what they would achieve independently.','Combining warehouses could save $3 million annually. Include transition costs when assessing that benefit.','valuation.html#merger','Acquisition model'],
    ['dividend','Dividend','A distribution a company makes to its shareholders, often in cash.','A $0.50 dividend on 200 shares pays $100 before tax.','valuation.html#allocation','Capital allocation'],
    ['buyback','Share buyback','A company’s repurchase of its own outstanding shares.','Spending $200 at $20 per share repurchases 10 shares. EPS can rise while total profit stays flat.','valuation.html#allocation','Capital allocation'],
    ['roic','Return on invested capital (ROIC)','After-tax operating profit divided by the operating capital invested to generate it.','A $100 project expected to add $12 of annual after-tax operating profit has a projected incremental ROIC of 12%.','valuation.html#allocation','Capital allocation']
  ]);
  group('earnings',[
    ['ebit','Earnings before interest and taxes (EBIT)','Profit before financing interest and income tax. The toolkit uses operating profit as a proxy.','Sales of $100 less $80 in operating expenses, including depreciation, give $20 of operating profit.','valuation.html#forecast','Forecast drivers'],
    ['ebitda','EBITDA','Earnings before interest, taxes, depreciation and amortization. It leaves out working capital changes and capital spending.','EBIT of $20 plus $5 of D&A gives EBITDA of $25.','valuation.html#peers','Peer analysis'],
    ['margin','Operating margin','Operating profit divided by revenue. It measures how much each dollar of sales contributes before financing and taxes.','A business earns $15 of operating profit on $100 of sales. Its operating margin is 15%.','valuation.html#forecast','Forecast drivers'],
    ['net-income','Net income','The profit or loss remaining after expenses, interest and tax for a period.','Revenue of $120 less all costs of $110 leaves $10 of net income.'],
    ['eps','Earnings per share (EPS)','Earnings attributable to common shareholders divided by weighted average common shares. Diluted EPS accounts for dilutive potential shares.','With $100 of common earnings and 50 weighted average shares, basic EPS is $2.'],
    ['surprise','Earnings surprise','The difference between reported earnings and a specified estimate for the same period and accounting basis.','Against an EPS estimate of $2, actual EPS of $2.10 beats by $0.10, or 5%.','earnings.html#tracker','Surprise tracker'],
    ['pe','Price-to-earnings ratio (P/E)','The market price of one share divided by earnings per share for a specified period.','Price of $30 and trailing EPS of $2 imply 15× trailing earnings. A negative EPS makes that comparison hard to interpret.','valuation.html#peers','Comparable companies'],
    ['current','Current ratio','Current assets divided by current liabilities. It is a starting point for reviewing short-term funding.','With $150 of current assets and $100 of current liabilities, the ratio is 1.5×. Check how easily inventory can turn into cash.','valuation.html#health','Financial health'],
    ['ltm','Last twelve months (LTM)','A rolling year of financial results ending at the most recent reporting period. Also called trailing twelve months or TTM.','Four consecutive quarters of sales of $20, $23, $22 and $25 give $90 of LTM revenue.'],
    ['mae','Mean absolute error (MAE)','The average size of forecast errors with their signs removed.','Errors of +$0.20 and −$0.10 per share give an MAE of $0.15 per share.','earnings.html#tracker','Surprise tracker']
  ]);

  const normalize=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'');
  function search(query,topic='') {
    const q=normalize(query);
    // Match short symbols such as EV and P/E without also matching "revenue" and "expenses".
    const exact=t=>normalize(t.id)===q || normalize(t.name)===q ||
      (t.name.endsWith(')') && normalize(t.name.split('(').at(-1))===q);
    const symbol=q.length===2 && terms.some(exact);
    const rank=t=>exact(t)?0:normalize(t.name).includes(q)?1:2;
    return terms.filter(t=>(!topic||t.topic===topic) && (symbol?exact(t):
      [t.id,t.name,t.definition,t.example,topics[t.topic][0]].some(x=>normalize(x).includes(q))))
      .sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'en'));
  }
  function shuffle(items,random) {
    const out=items.slice();
    for (let i=out.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function practice(topic,known,random=Math.random) {
    const candidates=shuffle(search('',topic),random);
    candidates.sort((a,b)=>Number(known.has(a.id))-Number(known.has(b.id)));
    return candidates.slice(0,5).map(term=>{
      const others=terms.filter(t=>t.topic===term.topic&&t.id!==term.id);
      const options=shuffle([term,...shuffle(others,random).slice(0,2)],random);
      return {term,options,answer:options.indexOf(term)};
    });
  }
  return {events,topics,terms,search,practice};
})();
if (typeof module!=='undefined') module.exports=Lessons;
