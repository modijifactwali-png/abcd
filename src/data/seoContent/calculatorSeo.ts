import type { ToolSeoProfile } from './types';

export type CalculatorToolSlug =
  | 'negative-marking-calculator'
  | 'percentage-calculator'
  | 'age-calculator'
  | 'discount-calculator'
  | 'bmi-calculator'
  | 'loan-emi-calculator'
  | 'sip-calculator'
  | 'compound-interest-calculator'
  | 'gst-calculator'
  | 'salary-calculator'
  | 'tax-calculator'
  | 'profit-margin-calculator'
  | 'sales-tax-calculator'
  | 'date-difference-calculator'
  | 'time-calculator'
  | 'average-calculator';

export const CALCULATOR_SEO: Record<CalculatorToolSlug, ToolSeoProfile> = {
  'negative-marking-calculator': {
    seoTitle: 'Negative Marking Calculator — Exam Marks & Percentage | Toolixoo',
    seoDescription:
      'Calculate final exam score, negative marking deductions (1/4, 1/3, 1/2, or custom), percentage, accuracy, and Pass/Fail status with visual breakdown charts.',
    whatIs:
      'Negative Marking Calculator is a student-focused exam score calculator that computes exact net marks, negative penalty deductions, percentage, accuracy rate, and Pass/Fail status from Total Questions, Maximum Marks, Attempted Questions, and Wrong Answers.',
    whyUse:
      'Competitive exams like UPSC, JEE Main, NEET, SSC CGL, IBPS PO, and RRB deduct fractional marks for wrong answers, making manual tallying error-prone after mock tests. Seeing positive marks, negative deductions, accuracy percentage, and a pie breakdown side by side helps students evaluate exam strategy immediately.',
    faqs: [
      {
        question: 'How does the calculator determine marks per question?',
        answer:
          'It divides Maximum Marks by Total Questions automatically (for instance, 500 marks ÷ 100 questions = 5 marks per question) and multiplies that by your chosen negative marking ratio.',
      },
      {
        question: 'Which competitive exam presets are included?',
        answer:
          'One-click presets are built in for UPSC Prelims (1/3), JEE Main (1/4), NEET UG (1/4), SSC CGL Tier-1 (1/4), IBPS/SBI PO (1/4), and RRB NTPC (1/3), alongside full custom inputs.',
      },
      {
        question: 'Can I change the passing percentage threshold?',
        answer:
          'Yes. The Passing Percentage field defaults to 33% and can be changed to any cutoff such as 40%, 50%, or your target exam cutoff.',
      },
      {
        question: 'Are my test scores saved or sent anywhere?',
        answer:
          'No. All exam calculations execute locally in your browser with zero account sign-in or server tracking.',
      },
    ],
  },

  'percentage-calculator': {
    seoTitle: 'Calculate Percentage Online Free — Formulas | Toolixoo',
    seoDescription:
      'Solve X% of Y, percentage increase, percentage decrease, and percentage difference online with clear visible formulas. Fast browser math for work and study.',
    whatIs:
      'Percentage Calculator is a multi-mode math utility that solves everyday percentage problems—including finding X% of Y, determining what percent one value is of another, and computing percentage increase, decrease, and symmetric difference—while showing the exact arithmetic formula used.',
    whyUse:
      'Business reports, grade weights, invoice markups, and KPI reviews rely on accurate percentage comparisons where sign mistakes or wrong base denominators cause costly errors. Seeing the live step-by-step formula lets you verify every figure before pasting it into a spreadsheet or slide deck.',
    faqs: [
      {
        question: 'What is the difference between percentage change and percentage difference?',
        answer:
          'Percentage change measures growth or decline relative to a starting baseline ((New - Old) / Old × 100), whereas percentage difference compares two symmetric values against their average without treating either as the original baseline.',
      },
      {
        question: 'How do I calculate a 15% increase on a price or salary?',
        answer:
          'Switch to the Percentage Increase / Decrease panel, enter your starting amount and 15%, and the tool computes both the exact added amount and the new final total.',
      },
      {
        question: 'Can I enter decimal values like 7.25% or negative changes?',
        answer:
          'Yes. All fields accept fractional decimals and compute cleanly with rounded readable display values.',
      },
      {
        question: 'Why does the calculator show the formula beside each result?',
        answer:
          'Showing the explicit equation makes it easy for students checking homework and analysts auditing financial decks to double-check every denominator at a glance.',
      },
    ],
  },

  'age-calculator': {
    seoTitle: 'Exact Age Calculator — Years, Months & Days | Toolixoo',
    seoDescription:
      'Calculate exact chronological age in years, months, days, weeks, and total days lived—plus your next birthday countdown. Accurate calendar and leap-year math.',
    whatIs:
      'Age Calculator computes exact chronological age between a birth date and today—or any target reference date—broken down into years, months, days, total weeks, total days lived, and the exact countdown until the next birthday.',
    whyUse:
      'School admissions, HR eligibility checks, passport applications, and insurance forms require exact calendar age as of a specific cutoff date. Manual subtraction easily trips over 28-, 30-, and 31-day months as well as leap years.',
    faqs: [
      {
        question: 'Does the Age Calculator account for leap years like February 29?',
        answer:
          'Yes. Calendar arithmetic uses real Gregorian month lengths including 29-day February leap years so total days lived and exact year-month-day breakdowns stay accurate.',
      },
      {
        question: 'Can I calculate my age on a specific past or future cutoff date?',
        answer:
          'Yes. Change the "Age at Date" field from today’s date to any past or future calendar date to check exam eligibility or retirement milestones.',
      },
      {
        question: 'How is the next birthday countdown calculated?',
        answer:
          'It compares the target date against the upcoming occurrence of your birth month and day, displaying the exact days remaining and the weekday your next birthday falls on.',
      },
      {
        question: 'Is my date of birth stored anywhere after I calculate my age?',
        answer:
          'No. The calculation executes purely inside your browser tab in memory and disappears as soon as you reset or leave the page.',
      },
    ],
  },

  'discount-calculator': {
    seoTitle: 'Discount Calculator — Sale Price & Stacked % | Toolixoo',
    seoDescription:
      'Calculate final sale price, total savings, stacked extra coupon discounts, and optional sales tax with multi-currency support. Instant shopping & pricing math.',
    whatIs:
      'Discount Calculator determines the exact final price and total amount saved after applying a percentage discount, an optional stacked second coupon discount, and optional sales tax—with multi-currency formatting for global shoppers and retailers.',
    whyUse:
      'Stacked promotions like "30% off plus an extra 15% off" do not equal 45% off because the second percentage applies to the already-reduced subtotal. Calculating the real stacked effective discount prevents checkout surprises and helps merchants price clearance campaigns accurately.',
    faqs: [
      {
        question: 'Why does 20% off plus an extra 10% off equal 28% instead of 30%?',
        answer:
          'Retailers apply stacked discounts sequentially: 20% off $100 leaves $80, and 10% off $80 saves $8 more—giving a final price of $72, or 28% total savings.',
      },
      {
        question: 'Does sales tax get calculated before or after the discount?',
        answer:
          'Standard retail checkout applies sales tax to the discounted price after coupons are deducted, which is the exact order shown in our itemized breakdown.',
      },
      {
        question: 'Can I switch currency symbols from USD to INR, EUR, or GBP?',
        answer:
          'Yes. Use the currency selector at the top of the workspace to format totals cleanly in USD, INR, EUR, GBP, CAD, or AUD.',
      },
      {
        question: 'How can store owners use this for promotional planning?',
        answer:
          'Merchants can test stacked promo codes alongside local tax rates to confirm checkout totals stay above target profit margins.',
      },
    ],
  },

  'bmi-calculator': {
    seoTitle: 'BMI Calculator — Metric & Imperial Healthy Range | Toolixoo',
    seoDescription:
      'Calculate your Body Mass Index (BMI) in kg/cm or lbs/ft-in instantly. View standard WHO BMI category and healthy weight range for your height.',
    whatIs:
      'BMI Calculator computes your Body Mass Index using either Metric (kilograms and centimeters) or Imperial (pounds, feet, and inches) measurements, mapping the score to standard World Health Organization adult categories and displaying the reference healthy weight range for your height.',
    whyUse:
      'Tracking general weight trends during fitness routines or health checkups is simpler when you can toggle seamlessly between metric and imperial units and immediately see the target weight band associated with your height.',
    faqs: [
      {
        question: 'What formula is used to calculate Body Mass Index?',
        answer:
          'In Metric units, BMI equals weight (kg) divided by height in meters squared (kg / m²). In Imperial units, it equals (weight in lbs ÷ height in inches²) × 703.',
      },
      {
        question: 'What are the standard adult BMI categories?',
        answer:
          'Standard adult thresholds are Underweight (below 18.5), Normal Weight (18.5 to 24.9), Overweight (25.0 to 29.9), and Obese (30.0 and above).',
      },
      {
        question: 'Does BMI account for muscle mass or body composition?',
        answer:
          'No. BMI is a general population screening ratio based solely on height and weight; athletes with high muscle mass may register higher scores despite low body fat. Consult a qualified healthcare clinician for personalized medical guidance.',
      },
      {
        question: 'Can I switch between feet/inches and centimeters without losing context?',
        answer:
          'Yes. Toggle the Metric or Imperial switch at the top of the calculator to enter whichever height and weight units you prefer.',
      },
    ],
  },

  'loan-emi-calculator': {
    seoTitle: 'Monthly Loan EMI Calculator & Schedule | Toolixoo',
    seoDescription:
      'Calculate monthly loan EMI, total interest payable, total repayment, and a full yearly amortization schedule with multi-currency support. Verify loans locally.',
    whatIs:
      'Loan EMI Calculator computes fixed monthly Equated Monthly Installments (EMI) for home mortgages, auto loans, student loans, and personal loans—complete with principal-versus-interest totals, a visible amortization formula, and a year-by-year payoff schedule.',
    whyUse:
      'Small differences in interest rate or loan tenure can add tens of thousands in lifetime interest. Inspecting the exact monthly obligation and yearly balance reduction table lets borrowers compare lender offers objectively before signing.',
    faqs: [
      {
        question: 'What mathematical formula calculates monthly loan EMI?',
        answer:
          'Standard reducing-balance EMI uses E = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is principal, r is monthly interest rate (annual rate ÷ 12 ÷ 100), and n is total monthly installments.',
      },
      {
        question: 'Why is interest higher in the early years of the amortization schedule?',
        answer:
          'Because monthly interest is charged on the remaining principal balance, early payments go heavily toward interest while later payments retire principal much faster.',
      },
      {
        question: 'Can I calculate loans in Rupees (INR), Dollars (USD), Pounds, or Euros?',
        answer:
          'Yes. Select your preferred currency from the selector bar to format the loan amount, monthly EMI, and amortization schedule cleanly.',
      },
      {
        question: 'How does changing tenure from 15 years to 20 years affect my loan?',
        answer:
          'Extending tenure lowers the required monthly EMI payment but significantly increases total interest paid over the life of the loan—compare both scenarios instantly by sliding the tenure input.',
      },
    ],
  },

  'sip-calculator': {
    seoTitle: 'SIP Calculator — Mutual Fund Return Estimator | Toolixoo',
    seoDescription:
      'Estimate Systematic Investment Plan (SIP) future value, total invested capital, and wealth gained over time with multi-currency support and yearly growth breakdown.',
    whatIs:
      'SIP Calculator projects the future corpus of disciplined monthly mutual fund or index fund investments based on your monthly contribution, expected annual return rate, and investment horizon, separating total money invested from compounded wealth gained.',
    whyUse:
      'Visualizing how steady monthly contributions compound over 5, 10, or 20 years helps investors set realistic retirement, education, or down-payment targets rather than relying on rough mental estimates.',
    faqs: [
      {
        question: 'How does the SIP calculator compute monthly compounded returns?',
        answer:
          'It applies the standard annuity-due future value formula FV = P × [((1 + i)^n − 1) / i] × (1 + i), where P is monthly investment, i is monthly expected return rate, and n is total months.',
      },
      {
        question: 'Are projected SIP returns guaranteed in real mutual funds?',
        answer:
          'No. Equity and hybrid mutual fund returns fluctuate with market conditions. Use conservative, moderate, and optimistic rate assumptions to stress-test your plan.',
      },
      {
        question: 'How much difference does starting a SIP five years earlier make?',
        answer:
          'Because compounding accelerates in later years, adding five extra years often multiplies estimated wealth gain far more than increasing the monthly amount later.',
      },
      {
        question: 'Does this calculator deduct capital gains taxes or fund expense ratios?',
        answer:
          'The projection models gross compounded growth at the rate you enter. Subtract estimated fund expense ratios from your expected annual return rate for a more conservative net forecast.',
      },
    ],
  },

  'compound-interest-calculator': {
    seoTitle: 'Compound Interest Calculator — APY & Growth | Toolixoo',
    seoDescription:
      'Calculate future value, total compound interest earned, and effective APY across daily, monthly, quarterly, or annual compounding with optional contributions.',
    whatIs:
      'Compound Interest Calculator models how an initial principal and optional recurring deposits grow over time under daily, monthly, quarterly, semi-annual, or annual compounding frequencies, displaying total interest earned and effective Annual Percentage Yield (APY).',
    whyUse:
      'Comparing savings accounts, certificates of deposit (CDs), fixed deposits, and long-term portfolios requires looking past nominal APR to actual compounding frequency and effective APY.',
    faqs: [
      {
        question: 'What is the difference between nominal APR and effective APY?',
        answer:
          'APR is the stated annual rate before compounding, while APY reflects the true annual return once interest starts earning interest within the year (e.g., 6% compounded monthly yields 6.17% APY).',
      },
      {
        question: 'Which compounding frequency generates the highest return?',
        answer:
          'More frequent compounding (such as daily or monthly) earns slightly more interest than annual compounding at the same nominal rate because accrued interest begins compounding sooner.',
      },
      {
        question: 'Can I include regular monthly additions alongside my starting balance?',
        answer:
          'Yes. Enter an optional recurring contribution to see how consistent deposits amplify long-term compound growth.',
      },
      {
        question: 'How is simple interest different from compound interest?',
        answer:
          'Simple interest calculates returns solely on your original principal, whereas compound interest reinvests each period’s earned interest so future periods grow exponentially.',
      },
    ],
  },

  'gst-calculator': {
    seoTitle: 'GST Calculator Online — Add or Remove GST Split | Toolixoo',
    seoDescription:
      'Add GST to net prices (exclusive) or reverse-calculate GST from total bills (inclusive) with instant CGST/SGST 50-50 split and standard slab presets.',
    whatIs:
      'GST Calculator computes Goods and Services Tax in both Exclusive (add GST to base price) and Inclusive (extract pre-tax base amount from a GST-inclusive invoice) modes, displaying exact tax totals along with the 50/50 CGST and SGST breakdown.',
    whyUse:
      'Small businesses, freelancers, and billing clerks regularly quote tax-exclusive estimates or reconcile tax-inclusive customer receipts. Reverse-extracting GST incorrectly by taking a flat percentage off the gross total is a common billing error this tool eliminates.',
    faqs: [
      {
        question: 'How do you reverse-calculate GST from a GST-inclusive bill?',
        answer:
          'Divide the gross total by (1 + GST Rate / 100) to find the true net taxable value. For example, removing 18% GST from 1,180 yields a 1,000 net base and 180 tax—not 18% of 1,180.',
      },
      {
        question: 'What do CGST and SGST mean in the tax breakdown?',
        answer:
          'For intra-state supplies under Indian GST rules, the total GST rate splits evenly into 50% Central GST (CGST) and 50% State GST (SGST), while inter-state supplies apply the full percentage as IGST.',
      },
      {
        question: 'Can I use this for Australian, Canadian, or New Zealand GST rates too?',
        answer:
          'Yes. Enter any custom tax rate—such as 5%, 10%, 12%, 15%, 18%, or 28%—and switch the currency symbol to match your country’s invoicing format.',
      },
      {
        question: 'Does the calculator round tax figures cleanly for invoices?',
        answer:
          'Yes. Net price, GST tax component, CGST/SGST halves, and grand total are formatted cleanly to two decimal places for ready entry into accounting software.',
      },
    ],
  },

  'salary-calculator': {
    seoTitle: 'Salary Calculator — Hourly to Annual & Net Pay | Toolixoo',
    seoDescription:
      'Convert hourly, daily, weekly, bi-weekly, monthly, and annual salary instantly. Estimate gross pay and after-tax take-home income with custom work hours.',
    whatIs:
      'Salary Calculator translates any pay rate—hourly, daily, weekly, bi-weekly, monthly, or annual—across every pay cadence simultaneously, using your custom weekly hours, working weeks per year, and estimated effective tax rate to project both gross and estimated take-home pay.',
    whyUse:
      'Job seekers comparing an hourly contract against a salaried full-time offer—or freelancers calibrating day rates—need an apples-to-apples breakdown across monthly budgets and yearly totals.',
    faqs: [
      {
        question: 'How does the calculator convert an hourly wage to an annual salary?',
        answer:
          'It multiplies your hourly rate by your weekly work hours (default 40) and working weeks per year (default 52, or fewer if accounting for unpaid time off).',
      },
      {
        question: 'Why does bi-weekly pay differ from twice-monthly pay?',
        answer:
          'Bi-weekly payroll issues 26 paychecks per year (every 14 days), whereas monthly divided by two equals 24 pay periods. The breakdown shows exact figures for each schedule.',
      },
      {
        question: 'Is the estimated net take-home pay an official payroll calculation?',
        answer:
          'It applies your entered effective deduction/tax percentage for fast budgeting. Actual payroll checks also vary with statutory social contributions, health premiums, and local brackets.',
      },
      {
        question: 'Can contractors use this to set freelance hourly rates?',
        answer:
          'Yes. Enter your desired annual gross income and adjust billable weeks (for example, 46 weeks) to see the minimum hourly or daily rate required.',
      },
    ],
  },

  'tax-calculator': {
    seoTitle: 'Income Tax Calculator — Marginal & Effective Rate | Toolixoo',
    seoDescription:
      'Estimate progressive income tax, standard deduction impact, marginal tax bracket, effective tax rate, and after-tax income with a transparent bracket table.',
    whatIs:
      'Tax Calculator estimates progressive income tax liability from gross annual income and deductions, breaking down tax owed slab-by-slab so you can see both your top marginal bracket and your true blended effective tax rate.',
    whyUse:
      'Many earners mistakenly assume moving into a higher tax bracket means their entire income gets taxed at the higher rate. Viewing a transparent slab-by-slab breakdown clarifies how progressive tiers actually work for salary planning and raises.',
    faqs: [
      {
        question: 'What is the difference between marginal tax rate and effective tax rate?',
        answer:
          'Your marginal tax rate applies only to the last slice of taxable income inside your highest bracket, whereas your effective tax rate equals total tax paid divided by total gross income.',
      },
      {
        question: 'How do deductions lower estimated tax liability?',
        answer:
          'Deductions reduce your taxable income before progressive brackets are applied, saving tax at your highest marginal rate rather than subtracting dollar-for-dollar from tax owed.',
      },
      {
        question: 'Can I inspect how much tax comes from each individual bracket?',
        answer:
          'Yes. The slab breakdown lists income taxed inside each tier alongside the exact tax contributed by that bracket.',
      },
      {
        question: 'Should I use this calculator to file official government tax returns?',
        answer:
          'Use it for rapid estimation and scenario planning. Always confirm official filings with current local tax authority schedules or a certified tax professional.',
      },
    ],
  },

  'profit-margin-calculator': {
    seoTitle: 'Profit Margin & Markup Calculator Online | Toolixoo',
    seoDescription:
      'Calculate gross profit, profit margin %, markup %, and target selling price from cost and revenue. Essential pricing math for e-commerce and agencies.',
    whatIs:
      'Profit Margin Calculator computes gross profit, profit margin percentage, and markup percentage from item cost and selling price—or works in reverse to calculate the exact selling price required to achieve a target gross margin.',
    whyUse:
      'Confusing markup with profit margin is one of the fastest ways for e-commerce sellers, wholesalers, and agencies to underprice products and lose money after shipping and ad costs. Instant dual margin/markup readouts keep pricing disciplined.',
    faqs: [
      {
        question: 'What is the difference between profit margin and markup?',
        answer:
          'Profit margin divides profit by selling price ((Revenue − Cost) / Revenue), while markup divides profit by cost ((Revenue − Cost) / Cost). A $50 item sold for $100 has a 100% markup but a 50% profit margin.',
      },
      {
        question: 'How do I find the selling price needed for a 40% profit margin?',
        answer:
          'Switch to Target Margin mode, enter your unit cost and 40%, and the calculator applies Selling Price = Cost / (1 − 0.40) automatically.',
      },
      {
        question: 'Can a profit margin ever exceed 100%?',
        answer:
          'No—because cost is positive, profit margin on a sale stays below 100%, whereas markup percentage can be 200%, 300%, or higher.',
      },
      {
        question: 'Should I include payment processing fees and shipping in unit cost?',
        answer:
          'Yes. Including landed cost—manufacturing, freight, packaging, and gateway fees—gives you true contribution margin instead of an inflated paper margin.',
      },
    ],
  },

  'sales-tax-calculator': {
    seoTitle: 'Sales Tax Calculator — Forward & Reverse Receipt | Toolixoo',
    seoDescription:
      'Add local sales tax to any net price or reverse-calculate pre-tax price and tax paid from a final receipt total. Clean multi-currency retail math.',
    whatIs:
      'Sales Tax Calculator computes the exact tax amount and final checkout total from a pre-tax price and local tax rate, and includes a Reverse mode that extracts the original pre-tax subtotal from a tax-inclusive receipt total.',
    whyUse:
      'Bookkeepers reconciling expense receipts, shoppers comparing state-by-state totals, and small retailers pricing point-of-sale menus need fast forward and reverse tax math without spreadsheet setup.',
    faqs: [
      {
        question: 'How does reverse sales tax extraction work on a final receipt?',
        answer:
          'It divides the final receipt total by (1 + Tax Rate / 100) to recover the exact pre-tax price, then subtracts that pre-tax price from the total to show the tax component.',
      },
      {
        question: 'Does the calculator support fractional local tax rates like 8.875%?',
        answer:
          'Yes. Enter any decimal rate (such as 6.25%, 7.5%, or 8.875%) used by state, county, and municipal tax districts.',
      },
      {
        question: 'Can I use Sales Tax Calculator for VAT in the UK or Europe?',
        answer:
          'Yes. The forward and reverse math for standard sales tax and VAT is identical—simply enter your country’s VAT percentage (e.g., 20%) and switch currency.',
      },
      {
        question: 'Why is reverse tax slightly smaller than multiplying the final total by the tax rate?',
        answer:
          'Because the final total already includes tax inside the denominator; multiplying the gross total directly double-counts tax on top of tax.',
      },
    ],
  },

  'date-difference-calculator': {
    seoTitle: 'Date Difference Calculator — Days & Workdays | Toolixoo',
    seoDescription:
      'Find exact years, months, days, total calendar days, weeks, business weekdays, and hours between two dates. Ideal for project timelines and deadlines.',
    whatIs:
      'Date Difference Calculator measures the exact span between any start and end date—breaking down total calendar days, years/months/days, full weeks, business weekdays (Monday–Friday), weekend days, and total hours.',
    whyUse:
      'Project managers scheduling sprint deliveries, HR teams verifying notice periods or probation lengths, and students counting days to exams need reliable calendar and workday counts that respect varying month lengths and leap years.',
    faqs: [
      {
        question: 'Does the business weekdays count exclude Saturdays and Sundays?',
        answer:
          'Yes. The weekday counter tallies Monday through Friday dates within your range and reports weekend days separately. Public holidays vary by region and can be subtracted manually.',
      },
      {
        question: 'What does the "Include end date (+1 day)" option do?',
        answer:
          'Counting inclusive days adds 1 day so a span from Monday to Friday counts all 5 working days rather than 4 overnight intervals—helpful for leave requests and billing periods.',
      },
      {
        question: 'Does it work if I compare dates decades apart?',
        answer:
          'Yes. Calendar arithmetic handles multi-decade spans and leap years accurately across past and future dates.',
      },
      {
        question: 'Can I swap start and end dates quickly?',
        answer:
          'Even if the start date is later than the end date, the tool computes the clean absolute calendar interval without returning confusing negative counts.',
      },
    ],
  },

  'time-calculator': {
    seoTitle: 'Time Duration Calculator — Add & Subtract Hours | Toolixoo',
    seoDescription:
      'Add or subtract hours, minutes, and seconds, or calculate exact elapsed shift duration between two clock times. Built for timesheets and video editing.',
    whatIs:
      'Time Calculator performs two essential clock calculations: adding or subtracting hours, minutes, and seconds cleanly across 60-minute rollovers, and measuring exact elapsed duration between a start clock time and an end clock time (including overnight shifts).',
    whyUse:
      'Summing employee timesheets, calculating podcast or video runtime totals, and logging billable consulting hours by hand frequently produces base-60 rollover mistakes (such as treating 1.45 hours as 1 hour 45 minutes).',
    faqs: [
      {
        question: 'How does the duration mode handle overnight work shifts?',
        answer:
          'When an end clock time is earlier than the start clock time (for example, 10:30 PM to 6:15 AM), the calculator recognizes the midnight crossing and returns the exact overnight elapsed duration.',
      },
      {
        question: 'Does Time Calculator show decimal hours for payroll timesheets?',
        answer:
          'Yes. Alongside hours, minutes, and seconds, decimal hour conversions let you multiply directly by an hourly billing rate without mental division by 60.',
      },
      {
        question: 'Can I add minutes over 60 or seconds over 60 directly?',
        answer:
          'Yes. Entering values like 90 minutes automatically normalizes into 1 hour and 30 minutes in the final output.',
      },
      {
        question: 'What is the difference between 1:30 and 1.30 hours?',
        answer:
          '1 hour 30 minutes equals 1.50 decimal hours, whereas 1.30 decimal hours equals 1 hour 18 minutes. Using a base-60 time calculator prevents payroll under- or over-billing.',
      },
    ],
  },

  'average-calculator': {
    seoTitle: 'Average Calculator — Mean, Median, Mode & SD | Toolixoo',
    seoDescription:
      'Compute arithmetic mean, median, mode, sum, min, max, range, and standard deviation from any comma- or line-separated list of numbers instantly.',
    whatIs:
      'Average Calculator analyzes any pasted list of numbers (separated by commas, spaces, or newlines) and calculates arithmetic mean, median, mode, count, sum, minimum, maximum, range, and standard deviation in one clear summary panel.',
    whyUse:
      'Looking at arithmetic mean alone hides skew caused by outliers in salaries, test scores, or response latencies. Seeing mean, median, mode, and standard deviation side by side gives analysts and students immediate statistical clarity without opening Excel.',
    faqs: [
      {
        question: 'When is Median more informative than Mean?',
        answer:
          'When a dataset contains extreme high or low outliers—such as household income or website load spikes—the median reflects the true midpoint value far better than a skewed arithmetic mean.',
      },
      {
        question: 'What formats can I paste numbers in?',
        answer:
          'Paste numbers separated by commas, spaces, tabs, semicolons, or line breaks (including direct column copies from Google Sheets or Excel).',
      },
      {
        question: 'What happens if every number in my list appears only once?',
        answer:
          'When no value repeats more frequently than others, the Mode display clearly reports that the dataset has no repeating mode rather than picking an arbitrary number.',
      },
      {
        question: 'What does Standard Deviation tell me about my numbers?',
        answer:
          'Standard deviation measures how tightly values cluster around the mean: a low standard deviation signals consistent readings, while a high figure indicates wide spread.',
      },
    ],
  },
};
