# Loan Default Risk Early Warning System

A developer-mode prototype for the SSE Fintech Lending AI case study. It combines mock borrower repayment and cash-flow signals, transparent heuristic scoring, role-scoped APIs, an Angular analyst dashboard, a borrower self-view, and optional Anthropic explanations.

> **Prototype boundary:** This is not a production credit decisioning system. Scores are heuristic indicators, not calibrated probabilities of default. Do not use the sample data or output to approve, reject, price, or automatically collect a loan.

## 1. Architecture and flow

```text
Fictional borrower records
        │
        ▼
Risk service (deterministic rules + documented thresholds)
        │
        ├── Risk category, signals, severity, recommended action
        │
        ▼
Express API ── JWT role checks + borrower assignment/ownership checks
        │
        ├── Optional Anthropic explanation (strict prompt + deterministic fallback)
        │
        ▼
Angular dashboard (analyst portfolio / borrower self-view)
```

- Backend: Node.js 20+, Express, JWT, Helmet, CORS and mock in-memory data.
- Frontend: Angular 20.
- No database or streaming infrastructure is required for this case-study prototype.
- Risk calculations are deterministic; only narrative phrasing is delegated to the optional LLM.

## 2. Requirements

- Node.js 20+ and npm.
- Angular CLI is not required globally; the frontend npm script uses the local CLI.
- Anthropic API key is optional. Without it, the API returns a rule-based explanation.

## 3. Run locally (developer mode)

Terminal 1 — backend:

```bash
cd backend
npm install
cp .env.example .env
# Set JWT_SECRET to a random value of at least 32 characters.
# ANTHROPIC_API_KEY may remain blank for the deterministic fallback.
# DEMO_PASSWORD defaults to demo123 if not set.
npm run dev
```

Backend: `http://localhost:3000`  
Health: `http://localhost:3000/api/health`

Terminal 2 — Angular frontend:

```bash
cd frontend-app
npm install
npm start
```

Open `http://localhost:4200`. The frontend expects the backend at `http://localhost:3000/api`.

## 4. Risk scoring, thresholds and assumptions

The score is clamped to 0–100. Only available signals add points; missing values are disclosed and are not treated as zero-risk evidence. The score is not a probability of default.

| Signal                  | Condition                                 | Points |
| ----------------------- | ----------------------------------------- | -----: |
| Repayment delay         | Maximum recorded delay 3–6 days           |      6 |
| Repayment delay         | Maximum recorded delay 7–14 days          |     12 |
| Repayment delay         | Maximum recorded delay 15+ days           |     20 |
| Delay trend             | Two latest recorded delays are increasing |     15 |
| Failed auto-debits      | 1–2 in last 30 days                       |     10 |
| Failed auto-debits      | 3+ in last 30 days                        |     20 |
| Income inflow decline   | 15–29%                                    |     10 |
| Income inflow decline   | 30%+                                      |     20 |
| Credit utilization      | 75–89%                                    |     10 |
| Credit utilization      | 90%+                                      |     15 |
| Missed partial payments | 1                                         |      5 |
| Missed partial payments | 2+                                        |     10 |

|  Score | Category  | Typical action                                                       |
| -----: | --------- | -------------------------------------------------------------------- |
|   0–24 | Low       | Routine monitoring and standard EMI reminder                         |
|  25–49 | Watchlist | Soft reminder and monitor signals                                    |
|  50–74 | High Risk | Proactive call and assess payment plan                               |
| 75–100 | Critical  | Prioritized human analyst review and affordable repayment discussion |

No repayment history returns `Insufficient Data` with a null score. It must not be interpreted as Low risk. The current prototype uses a simple increasing-delay comparison of the two latest entries and mock monthly income/utilization snapshots.

## 5. Demo credentials, walkthrough and screenshots

All identities and financial records are fictional. The default shared demo password is `demo123` (configurable through `DEMO_PASSWORD` in `backend/.env`). Change it before sharing a demo environment.

| Role      | Email               | Password  | Access                             |
| --------- | ------------------- | --------- | ---------------------------------- |
| Analyst 1 | `analyst@test.com`  | `demo123` | Borrowers assigned to `analyst1`   |
| Analyst 2 | `analyst2@test.com` | `demo123` | Borrowers assigned to `analyst2`   |
| Borrower  | `borrower@test.com` | `demo123` | Own risk explanation for B123 only |

### Login pages

The demo provides separate entry points for analyst and borrower sign-in. Capture each page before signing in:

- Analyst login: `docs/screenshots/01-analyst-login.png`
- Borrower login: `docs/screenshots/06-borrower-login.png`

Use only fictional demo credentials in screenshots. Never include real passwords, API keys, JWTs or customer information.

### Analyst demo walkthrough

1. Start the backend and frontend using section 3.
2. Capture the analyst login page, then sign in as `analyst@test.com` / `demo123`.
3. Confirm portfolio totals and risk-category counts are displayed.
4. Search for a borrower ID or name, then filter by Critical, High Risk, Watchlist or Low.
5. Select a borrower and explain the displayed score, source signals and recommended human action.
6. Select **Generate AI explanation**. With a valid `ANTHROPIC_API_KEY`, the source is `claude`; without it or when the provider fails, the source is `rule-based-fallback`.
7. Select **What if next EMI is missed?** and compare before/after risk. The simulation is non-persistent.
8. Sign out and sign in as Analyst 2 to demonstrate assignment-level data isolation.

### Borrower demo walkthrough

1. Capture the borrower login page, then sign in as `borrower@test.com` / `demo123`.
2. Confirm the borrower sees only B123's own risk category, score, explanation signals and recommended action.
3. Attempting to access another borrower's record or the analyst portfolio is denied by the API.

### Screenshot checklist

Capture all screenshots from the running local application and save them in `docs/screenshots/`:

| Filename                       | What it demonstrates                                                 |
| ------------------------------ | -------------------------------------------------------------------- |
| `01-analyst-login.png`         | Analyst sign-in page                                                 |
| `02-analyst-portfolio.png`     | Analyst portfolio summary and risk-category counts                   |
| `03-borrower-risk-detail.png`  | Selected borrower, score, signals and recommended action             |
| `04-ai-explanation.png`        | Explanation and its source label (`claude` or `rule-based-fallback`) |
| `05-missed-emi-simulation.png` | Non-persistent before/after missed-EMI scenario                      |
| `06-borrower-login.png`        | Borrower sign-in page                                                |
| `07-borrower-self-view.png`    | Borrower-only dashboard                                              |

The screenshot instructions and directory layout are in [`docs/screenshots/README.md`](docs/screenshots/README.md). Screenshots are not included until they have been captured from the real application; do not add placeholders or fabricated UI images.

## 6. API endpoint summary

All endpoints except health and login require `Authorization: Bearer <token>`.

| Method | Endpoint                                 | Access                    | Purpose                                                |
| ------ | ---------------------------------------- | ------------------------- | ------------------------------------------------------ |
| GET    | `/api/health`                            | Public                    | Liveness check                                         |
| POST   | `/api/auth/login`                        | Public, throttled         | Simulated demo login; returns a 2-hour JWT             |
| GET    | `/api/borrowers`                         | Analyst                   | Assigned borrower list with risk data, sorted by score |
| GET    | `/api/borrowers/:id`                     | Owner or assigned analyst | Borrower summary and risk data                         |
| GET    | `/api/dashboard/summary`                 | Analyst                   | Assigned portfolio category counts                     |
| GET    | `/api/alerts`                            | Analyst                   | Assigned non-Low risk alerts                           |
| GET    | `/api/borrowers/:id/explanation`         | Owner or assigned analyst | Grounded explanation with deterministic fallback       |
| POST   | `/api/borrowers/:id/simulate-missed-emi` | Assigned analyst          | Non-persistent missed-EMI scenario                     |

Example login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"analyst@test.com","password":"demo123"}'
```

## 7. Testing and explicit scenarios

Run backend tests:

```bash
cd backend
npm test
```

Run Angular tests and production compilation:

```bash
cd frontend-app
npm test -- --watch=false
npm run build
```

| Scenario                                                           | Expected result                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Healthy repayment history and no adverse signals                   | Low score/category and routine monitoring                          |
| Increasing delays, failed debits, income drop and high utilization | Score increases; category can reach Critical                       |
| No repayment history                                               | `Insufficient Data`, null score; never Low by default              |
| Missing income or utilization                                      | Explicit unavailable-data signal; no points for that missing field |
| Invalid credentials                                                | HTTP 401                                                           |
| Missing, malformed, expired or invalid JWT                         | HTTP 401                                                           |
| Borrower requests analyst portfolio                                | HTTP 403                                                           |
| Borrower requests another borrower's ID                            | HTTP 403/404; no record disclosure                                 |
| Analyst requests unassigned borrower                               | HTTP 404; no record disclosure                                     |
| Analyst requests own assigned portfolio                            | Only assigned records are returned                                 |
| Anthropic key absent, timeout, malformed JSON or provider error    | Rule-based fallback; API remains usable                            |
| LLM suggests a key reason not in computed signals                  | Reject model result and use deterministic fallback                 |
| Simulate missed EMI                                                | Before/after scores returned; source borrower record unchanged     |
| Unknown route                                                      | HTTP 404 JSON response                                             |

Backend tests use Node's built-in test runner and exercise the risk service and HTTP access boundaries. Angular tests cover the app shell. The manual walkthrough above covers the interactive demo flow.

## 8. Security, privacy and production-readiness notes

**Readiness status: development/demo prototype, not production-ready.** The controls below reduce common demo risks, but the in-memory users/data, shared demo password and process-local throttling are not suitable for a real lending environment.

### Implemented prototype controls

- JWT authentication with a minimum 32-character configured secret, 2-hour expiry, issuer/audience checks and HS256-only verification.
- Role checks and borrower ownership/analyst-assignment checks are performed server-side; hiding UI controls is not treated as authorization.
- Analyst list/detail responses omit raw transaction records and internal assignment metadata.
- Helmet security headers, JSON body size limit, explicit CORS allowlist and a basic in-memory login throttle are enabled.
- Anthropic output cannot change the computed category, score or recommended action. Returned key reasons must exactly match computed signals; invalid/unavailable AI output falls back to deterministic explanation.
- `.env` is excluded from source control; `.env.example` contains placeholders only.

### What a real deployment still needs

- Replace demo users/shared passwords with an identity provider, password hashing, MFA and account lifecycle controls.
- Store signing secrets in a managed secret store; rotate any credential that has ever been committed or shared. Use HTTPS and secure, HttpOnly, SameSite cookies or a carefully managed token strategy.
- Replace in-memory mock data and login throttling with durable storage and a distributed rate limiter. Enforce tenant/borrower ownership in database queries, not only application filters.
- Add audit logs for access, score changes, explanations and analyst actions; redact sensitive fields and define retention/deletion policies.
- Encrypt data in transit and at rest; apply least-privilege service/database access and data minimization.
- Validate and monitor model-provider data handling, retention and regional requirements before sending financial data to an LLM. Send only the minimum necessary derived signals.
- Add operational monitoring, alerting, backups, dependency scanning, CI tests, load testing, disaster recovery and a formal threat model.
- Calibrate and validate any future predictive model against representative, consented, governed data; assess bias, drift and false positives. Require human review and appeal paths. Never automate adverse credit action from this prototype score.

### Limitations and trade-offs

The sample is small, static and fictional. There is no database, refresh scheduler, real-time ingestion, calibrated model, formal audit store or production identity system. The login throttle is process-local and resets on restart. The risk score is an interpretable heuristic, and its thresholds are demonstration assumptions rather than empirically validated cutoffs.

## 9. Demo presentation outline

1. **Problem:** intervene before a missed EMI rather than react after delinquency.
2. **Signals:** repayment delay trend, failed auto-debits, income inflow change, utilization and missed partial payments.
3. **Explainability:** deterministic score, category, exact signals and operational action.
4. **Workflow:** analyst portfolio → borrower detail → AI/fallback explanation → scenario simulation.
5. **Privacy:** analyst assignment boundary and borrower self-only boundary, enforced by API.
6. **Trade-offs:** heuristic, mock data, optional LLM, insufficient-data handling and what must change before production.

## 10. Sample data schema

Each fictional borrower record includes `id`, `name`, `loanAmount`, `emiAmount`, `outstandingBalance`, `nextDueDate`, `paymentDelays[]`, `failedAutoDebits30d`, `incomeCurrent`, `incomePrevious`, `utilization`, `partialPaymentsMissed`, `assignedAnalyst` and `transactions[]`. Transaction records contain `date`, `type` and `amount`. Raw transaction details are not returned by the borrower list/detail endpoints.
