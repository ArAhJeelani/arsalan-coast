/**
 * Everything the site says about Arsalan lives here. Source of truth: the December 2026 resume.
 *
 * A project metric is shown only when `status` is 'verified', which means a benchmark, test run or
 * document in that project's repository backs it. The others stay in this file so they can be
 * switched on once there is evidence. See docs/CLAIMS.md.
 */
export interface Metric {
  value: string;
  label: string;
  status: 'verified' | 'unverified';
  /** Where the number comes from, shown as small print under it. */
  basis: string;
}
export interface Part { id: string; name: string; plain: string; detail: string }
export interface Project {
  id: 'networklens' | 'speedbump' | 'dua';
  name: string;
  line: string;
  summary: string;
  stack: string[];
  repo: string | null;
  metrics: Metric[];
  flow: { parts: Part[]; /** Index of a part that runs beside the previous one. */ parallel?: number };
  study: { problem: string; why: string; approach: string; decisions: [string, string][]; challenges: string; performance: string; testing: string; limits: string[]; next: string[] };
}

export const person = {
  name: 'Arsalan Jeelani',
  email: 'aajeelan@uwaterloo.ca',
  github: 'https://github.com/ArAhJeelani',
  linkedin: 'https://www.linkedin.com/in/arsalan-jeelani/',
  resume: '/Arsalan-Jeelani-Resume.pdf',
};

export const projects: Project[] = [
  {
    id: 'networklens',
    name: 'NetworkLens',
    line: 'See where a page load actually goes.',
    summary: 'A Chrome DevTools extension that records a tab’s network activity, draws it as a waterfall and points out what is worth fixing.',
    stack: ['TypeScript', 'React', 'Chrome DevTools Protocol', 'IndexedDB'],
    repo: null,
    metrics: [
      { value: '10,000+', label: 'requests in one session', status: 'verified', basis: 'Synthetic sessions, also stress-tested at 50,000' },
      { value: '33.5 ms', label: 'p95 waterfall update at 10,000 requests', status: 'verified', basis: 'Headless Chrome, synthetic rows. The target was 50 ms' },
      { value: '252', label: 'automated tests passing', status: 'verified', basis: 'Full suite, 30 December 2026' },
      { value: '95%', label: 'detection precision across 20+ sites', status: 'unverified', basis: 'ACTIONS.md lists the labelled study as outstanding' },
    ],
    flow: { parts: [
      { id: 'events', name: 'Browser events', plain: 'Chrome reports each request as it finishes.', detail: 'The DevTools panel listens to the inspected tab only. Headers, cookies, bodies and query strings are dropped at this boundary, so they never reach storage.' },
      { id: 'capture', name: 'Capture pipeline', plain: 'Raw events become tidy, comparable rows.', detail: 'Each entry is normalized to one row: method, address, status, sizes and seven timing phases. URLs are signed with a temporary key, so repeats can be matched without keeping the query. Rows reach the interface in batches.' },
      { id: 'storage', name: 'IndexedDB', plain: 'Sessions you choose to save stay on your machine.', detail: 'Saving is always explicit. Session details and rows are written in one transaction, so a failed write cannot leave half a recording. From 5,000 rows the work moves to a worker.' },
      { id: 'engine', name: 'Diagnostics engine', plain: 'Five detectors look for things worth checking.', detail: 'Duplicates, request bursts, slow responses, oversized payloads and errors. The engine is plain TypeScript with no browser or React imports, so it can be tested without a browser.' },
      { id: 'waterfall', name: 'Waterfall', plain: 'Everything lands on one timeline.', detail: 'Bars are drawn on a canvas and only the visible rows get labels, about 31 at a time. New arrivals are merged into the sorted time index rather than rebuilding it.' },
    ] },
    study: {
      problem: 'The browser’s network panel shows every request, but leaves the reading to you. Whether a page is slow because of one bad endpoint, a repeated fetch or an enormous image is something you have to work out row by row.',
      why: 'The aim was a recorder that suggests where to look first, explains the rule behind each suggestion, and keeps the recording on the developer’s own machine.',
      approach: 'Capture, analysis and display are separate layers. The analysis layer takes normalized rows and returns ranked findings, each with its measurements, the rule that fired and a confidence level.',
      decisions: [
        ['Findings are candidates, not verdicts', 'Two identical GETs can be legitimate. Duplicates are reported as “potential”, at medium confidence, and evenly spaced repeats are recognized as polling.'],
        ['Slow is judged two ways', 'A fixed threshold catches slow responses. An interquartile fence catches a response that is unusual for its own endpoint, once there are 12 comparable samples.'],
        ['Privacy at the capture boundary', 'Sensitive fields are never recorded, which is safer than recording them and cleaning up later.'],
      ],
      challenges: 'The first full-height run at 10,000 rows took 57.7 ms at p95 and missed the 50 ms goal. Working out the visible slice before React commits removed a second render and brought it to 33.5 ms.',
      performance: 'Analysis of 10,000 rows takes about 70 ms, long enough to drop frames, so sessions from 5,000 rows run in a worker. The worker is slower end to end because rows must be copied, but the panel stays responsive while it works.',
      testing: '252 automated tests cover capture, detectors, comparison and storage. A separate browser suite drives real Chrome with synthetic traffic and checks canvas pixels, keyboard control, filtering and IndexedDB persistence.',
      limits: ['Benchmarks use synthetic traffic in headless Chrome, so live capture will behave differently.', 'Only requests that Chrome reports as finished are recorded.', 'Hidden request headers can make two matching requests differ, which can cause false duplicates.'],
      next: ['Measure detection precision against a hand-labelled set of 20 or more real sites.', 'Compare a real application before and after a fix.', 'Reduce the cost of copying large reports out of the worker.'],
    },
  },
  {
    id: 'speedbump',
    name: 'SpeedBump',
    line: 'Find out what a trading idea costs.',
    summary: 'An event-driven backtesting engine that replays daily prices one bar at a time and accounts for every cent of fees and slippage.',
    stack: ['Python', 'FastAPI'],
    repo: 'https://github.com/ArAhJeelani/Speedbump',
    metrics: [
      { value: '348 ms', label: 'to replay 100,000 market bars', status: 'verified', basis: 'Baseline strategies. Indicator strategies take 0.6 to 1.1 s' },
      { value: '4', label: 'research strategies, plus three baselines', status: 'verified', basis: 'Trend, mean reversion, momentum and breakout' },
      { value: '255', label: 'automated tests passing', status: 'verified', basis: 'Full suite, 30 December 2026' },
      { value: '1,000+', label: 'configurations, 10 assets, 15 years', status: 'unverified', basis: 'docs/RESEARCH_REPORT.md records 0 real-data configurations' },
      { value: 'Walk-forward', label: 'validation out of sample', status: 'unverified', basis: 'No walk-forward code in the public repository' },
    ],
    flow: { parts: [
      { id: 'data', name: 'Market data', plain: 'Daily prices, checked before use.', detail: 'Imports reject impossible dates, conflicting duplicates and highs below lows. Every saved dataset carries a checksum that is verified on load. The final 20% of history stays locked.' },
      { id: 'strategy', name: 'Strategy', plain: 'Sees today and earlier. Never tomorrow.', detail: 'The engine hands over one bar per day, so future bars do not exist anywhere the strategy can reach. Indicators update incrementally instead of recomputing their window.' },
      { id: 'orders', name: 'Orders', plain: 'A decision waits for the next open.', detail: 'A signal from day t’s close can fill no earlier than day t+1’s open. An order still waiting after the last bar is reported as unexecuted.' },
      { id: 'execution', name: 'Execution simulation', plain: 'Every fill is a little worse than the price you saw.', detail: 'Buys pay slippage above the open and round up to the next cent. Sells receive less and round down. Rounding can never flatter a result.' },
      { id: 'portfolio', name: 'Portfolio accounting', plain: 'Whole cents, every day.', detail: 'Cash and fees are integers. Equity always equals starting cash plus realized and unrealized profit, and property tests check that after every trade.' },
      { id: 'analysis', name: 'Performance analysis', plain: 'Return, risk and cost, side by side.', detail: 'Net return, maximum drawdown, Sharpe ratio, exposure and total costs, compared with buy and hold. A ratio that would divide by zero is reported as undefined.' },
    ] },
    study: {
      problem: 'A backtest is easy to get wrong in your own favour. Trade on a price you could not have known, or leave out costs, and almost any idea looks profitable.',
      why: 'SpeedBump asks which strategies held up historically, under what conditions and why, in a form that somebody else can reproduce exactly.',
      approach: 'The engine is a strict daily loop: fill yesterday’s orders at the open, value the portfolio at the close, then show the strategy the finished bar. The same inputs always produce byte-identical results.',
      decisions: [
        ['Look-ahead is prevented by structure', 'Strategies receive a history object that grows by one bar a day. There is no future array to index into by mistake.'],
        ['Money is integer cents', 'Floating-point cents drift over thousands of trades. Integers do not, so accounting identities can be tested for equality.'],
        ['The experiment was fixed first', 'Strategies, parameters and the asset universe were committed before any real data was seen, and a test fails if they change.'],
      ],
      challenges: 'A 200-day average needs 200 days before it can say anything. Early runs spent those days idle, which unfairly penalised slower strategies. The runner now feeds earlier bars to warm up indicators, and discards any orders they produce.',
      performance: 'Replaying 100,000 bars takes about 350 ms for the baselines and up to 1.1 s for mean reversion, whose exact decimal square roots cost the most. A monotonic queue makes the 200-day rolling maximum about ten times faster than rescanning the window.',
      testing: '255 tests, including property tests that scramble all prices after a given day and confirm earlier decisions do not change.',
      limits: ['No real historical data has been tested in the public repository yet, so it makes no claim about profitability.', 'One asset at a time, long only, with daily bars.', 'Slippage is a flat assumption, with no market impact or taxes.'],
      next: ['Run the pre-registered experiment on seven real ETFs from 2010 to 2025.', 'Repeat it with higher costs to see which results are fragile.', 'Add walk-forward tests over several periods.'],
    },
  },
  {
    id: 'dua',
    name: 'One Dua Away',
    line: 'Search by how you feel, not what it’s called.',
    summary: 'A mobile-first app for finding sourced Islamic supplications, building personal routines and reading them without a connection.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'PostgreSQL'],
    repo: null,
    metrics: [
      { value: '42% → 79%', label: 'of test queries return a result', status: 'verified', basis: 'Keyword only against hybrid: 10 and 19 of 24 development queries, from a 36-query set' },
      { value: '0.218 ms', label: 'median hybrid search', status: 'verified', basis: '1,920 warm searches on a development laptop' },
      { value: '66', label: 'sourced entries in Arabic and English', status: 'verified', basis: 'Published catalog' },
      { value: '258', label: 'automated tests passing', status: 'verified', basis: 'Full suite, 30 December 2026' },
      { value: '30+', label: 'users', status: 'unverified', basis: 'No usage record in the repository' },
    ],
    flow: { parallel: 2, parts: [
      { id: 'query', name: 'Search query', plain: 'Type a feeling, a phrase or a verse number.', detail: 'Text is normalized across accents and Arabic letter forms. A citation such as 20:114 skips ranking and looks up the source directly.' },
      { id: 'keyword', name: 'Keyword retrieval', plain: 'Finds the words you used.', detail: 'Exact titles score highest, then exact wording, then individual terms. Topic cues add points, so “exams” also reaches entries about knowledge.' },
      { id: 'semantic', name: 'Semantic retrieval', plain: 'Finds what you meant.', detail: 'A 64-dimension embedding model, packed to four bits per value, compares your words with each entry’s English meaning. It runs on the device and works offline.' },
      { id: 'ranking', name: 'Hybrid ranking', plain: 'Adds the evidence together.', detail: 'A similarity of at least 0.37 adds a bounded bonus to the keyword and topic scores. An entry can also qualify on meaning alone.' },
      { id: 'results', name: 'Results', plain: 'Existing, sourced entries only.', detail: 'Search selects from the catalog and never writes text. Every result keeps its Arabic, translation and source link, along with the reason it matched.' },
    ] },
    study: {
      problem: 'People rarely know the name of the supplication they need. They know they are worried about an exam, or that they miss someone. Keyword search returned nothing for more than half of the test queries.',
      why: 'The app is meant to shorten the distance between a feeling and a sourced text, on a phone, including when there is no signal.',
      approach: 'Two retrieval methods run over the same catalog and their evidence is combined. All of it happens in the browser, so a private search never leaves the device.',
      decisions: [
        ['Retrieve, never generate', 'Religious text must be exact. The search returns references to catalog entries, so it has no way to compose Arabic, a translation or a citation.'],
        ['A small model on the device', 'The model file is 1.36 MB. It is far less capable than a hosted model, but it is free, private and available offline.'],
        ['No vector database', 'Comparing a query with 66 vectors takes a fraction of a millisecond. A database index would add a network trip to solve a problem that is not there.'],
      ],
      challenges: 'Edits made offline can collide with edits from another device. Each write carries a mutation ID and the revision it expects. That lets the app recognise a write that succeeded but whose reply was lost, and hold on to local edits when there is a real conflict.',
      performance: 'Median hybrid search is 0.218 ms, with 0.493 ms at p95. Decoding the model takes about 22 ms once. These timings exclude rendering and the first download.',
      testing: '258 automated tests cover search, synchronization, planning and database policies. Browser checks exercise the installed offline worker, including a first semantic search with no connection.',
      limits: ['Coverage counts queries that return something. Whether those results are relevant still needs human grading.', 'The model understands English best. Arabic queries rely on keyword matching.', 'The test set is small, so one query moves coverage by about four points.'],
      next: ['Finish human relevance grading, then measure precision on the held-out queries.', 'Test offline recovery on physical iOS and Android devices.', 'Have a second reviewer check sources and translations.'],
    },
  },
];

export const experience = {
  reality: {
    role: 'Software Developer', place: 'University of Waterloo Reality Labs', dates: 'October 2026 – Present', where: 'Waterloo, ON',
    points: [
      'Researching machine learning and computer vision with a Waterloo research team, focused on real-time hand tracking, gesture recognition and hardware acceleration in immersive VR.',
      'Built a real-time hand gesture recognizer with Python, MediaPipe and PyTorch. It classifies eight gestures at 95% accuracy and 30 FPS on a laptop webcam.',
    ],
  },
  fym: {
    role: 'Front End Developer', place: 'Free Your Mind', dates: 'October 2025 – June 2026', where: 'Remote, Canada',
    points: [
      'Developed responsive pages and reusable article components with TypeScript, JavaScript, HTML, CSS and WordPress.',
      'Integrated about 150 articles into the site, standardizing headings, images, links and layouts.',
    ],
  },
};

export const education = {
  school: 'University of Waterloo', degree: 'Bachelor of Computer Science', dates: 'September 2026 – June 2031', where: 'Waterloo, Ontario', gpa: '3.7',
  activities: 'Waterloo Reality Labs',
  courses: ['Discrete Mathematics', 'Calculus I', 'Calculus II', 'Linear Algebra', 'Functional Programming'],
};

export type Work = 'networklens' | 'speedbump' | 'dua' | 'reality' | 'fym';
export const works: Record<Work, { name: string; hash: string }> = {
  networklens: { name: 'NetworkLens', hash: '#networklens' },
  speedbump: { name: 'SpeedBump', hash: '#speedbump' },
  dua: { name: 'One Dua Away', hash: '#dua' },
  reality: { name: 'Waterloo Reality Labs', hash: '#experience' },
  fym: { name: 'Free Your Mind', hash: '#experience' },
};
/** Links come from the resume. An empty list means the resume names the skill but no work shown here. */
export const skills: { group: string; items: [name: string, usedIn: Work[]][] }[] = [
  { group: 'Languages', items: [
    ['Python', ['speedbump', 'dua', 'reality']], ['TypeScript', ['networklens', 'dua', 'fym']], ['JavaScript', ['fym']],
    ['HTML/CSS', ['fym']], ['SQL', ['dua']], ['Java', []], ['Swift', []], ['C++', []],
  ] },
  { group: 'Frameworks and libraries', items: [
    ['React', ['networklens', 'dua']], ['FastAPI', ['speedbump', 'dua']], ['Tailwind CSS', ['dua']], ['PyTorch', ['reality']],
    ['Next.js', []], ['SwiftUI', []], ['Core ML', []],
  ] },
  { group: 'Databases and APIs', items: [['PostgreSQL', ['dua']], ['RESTful APIs', ['speedbump', 'dua']], ['MongoDB', []]] },
  { group: 'Developer tools', items: [['Git', []], ['GitHub', []], ['Docker', []], ['Codex', []], ['Claude Code', []]] },
];

export const sections: [hash: string, label: string][] = [
  ['#work', 'Work'], ['#experience', 'Experience'], ['#about', 'About'], ['#skills', 'Skills'], ['#contact', 'Contact'],
];
