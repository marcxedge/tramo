# Code Review Rules

Tramo cuts fixed-length CO2/N2O measurement windows out of a gas analyzer log.
The same processing rules live in R (`R/gas_windows.R`) and TypeScript
(`web/src/domain/`). Both must give identical output.

## Processing rules (both implementations)

- Keep only `Time Stamp`, `CO2 (ppm)` and `N2O (ppm)` from the analyzer file.
- A window is `[start, start + duration)`: the last second is excluded. Default duration 120 s.
- The date comes from the first analyzer record.
- Order windows by real start time; keep the spreadsheet row as `N.º Excel`.
- Report overlapping windows and windows outside `[duration, duration + 1]` readings. Never trim or drop data silently.
- Output: one sheet named `Datos` with columns `N.º Excel`, `Hora inicio`, `Time Stamp`, `CO2 (ppm)`, `N2O (ppm)`. CO2/N2O are numbers, `Time Stamp` is the original text, `Hora inicio` is an Excel time.
- A change to these rules must change both implementations and both test suites (`tests/testthat/`, `web/src/domain/*.test.ts`).

## TypeScript / React (web/)

- `strict` TypeScript; no `any`, no non-null assertions on values that can really be missing.
- Domain code in `src/domain/` is pure: no React, no DOM, no `fetch`. UI calls it through hooks.
- Functional components with named exports, one component per file with its own CSS file.
- Colours only through CSS variables from `src/styles/tokens.css`; both `dark` and `light` themes must work.
- Values read from uploaded files are rendered as text (JSX), never as HTML.
- User-facing copy is Spanish, sentence case; error messages say what failed and where (row, column).
- Accessibility: visible focus, labelled inputs, 44 px minimum targets.

## R

- Pure functions in `R/`; `app.R` only wires UI and server.
- Call package functions with `pkg::fn` inside `R/` files.
- Errors use `stop(..., call. = FALSE)` with a Spanish message that names the problem.

## General

- Identifiers, comments and commit messages in English; Conventional Commits.
- Do not commit measurement data (`*.xlsx`, `*.csv`, `output/`, `data/`).
