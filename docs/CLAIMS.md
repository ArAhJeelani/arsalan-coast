# Claims and their evidence

Checked 30 December 2026 against the local project folders. The site only shows a project metric whose
`status` is `'verified'` in `src/content.ts`. To publish one of the others, add the evidence, then change its status.

| Claim | Status | Evidence |
| --- | --- | --- |
| NetworkLens: 10,000+ requests per session | Verified (synthetic) | `BENCHMARKS.md`, 10,000 and 50,000 rows in headless Chrome |
| NetworkLens: under 50 ms p95 visualization update | Verified (synthetic) | `BENCHMARKS.md`, 33.5 ms at 10,000 rows |
| NetworkLens: 60+ automated tests | Verified | 252 passing |
| NetworkLens: 95% detection precision, 20+ websites | **Not verified** | `ACTIONS.md` lists this study as outstanding |
| SpeedBump: 100,000 bars in 348 ms | Verified, baselines only | Re-run: buy and hold 316 ms, random 352 ms, indicator strategies 596 to 1,147 ms |
| SpeedBump: 250+ tests, four strategies | Verified | 255 passing |
| SpeedBump: 1,000+ configurations, 10 assets, 15 years | **Contradicted** | `docs/RESEARCH_REPORT.md`: "Configurations evaluated so far on real data: 0", seven ETFs planned |
| SpeedBump: walk-forward validation | **Not found** | Only mentioned as a future test |
| SpeedBump: FastAPI | **Not found** | The runtime uses only the standard library. Listed on the site because the resume lists it |
| One Dua Away: 42% to 79% coverage | Verified | 10/24 and 19/24 development queries, `docs/search-quality-evaluation.md` |
| One Dua Away: 0.218 ms median | Verified | Same document |
| One Dua Away: 66 entries, 165+ tests | Verified | 66 published entries, 258 passing |
| One Dua Away: 30+ users | **Not verified** | No usage record found |
| One Dua Away: FastAPI | **Not found** | The backend is Supabase with PostgreSQL. Listed on the site because the resume lists it |
| Reality Labs: eight gestures, 95%, 30 FPS | Taken from the resume | The hand tracking project folder is empty, so this was not re-checked |
