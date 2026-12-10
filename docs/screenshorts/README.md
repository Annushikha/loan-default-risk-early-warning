# Demo Screenshots

This directory contains screenshots captured from the running Loan Default Risk Early Warning System.

All screenshots must be captured from the actual application. Do not use fabricated or redesigned screenshots.

## Required Screenshots

### 1. Analyst Login Page

**Filename:** `01-analyst-login.png`

Capture the analyst login page showing:

- Application name and branding.
- Analyst login form.
- Email and password fields.
- Login button.
- Form validation, if available.

### 2. Analyst Portfolio Dashboard

**Filename:** `02-analyst-portfolio.png`

Capture the analyst dashboard showing:

- Total borrowers.
- Risk category summary.
- Low-risk borrowers.
- Watchlist borrowers.
- High-risk borrowers.
- Critical-risk borrowers.
- Borrower portfolio or risk alerts list.

### 3. Borrower Risk Details

**Filename:** `02-borrower-risk-detail.png`

Capture the borrower details page showing:

- Borrower information.
- Loan information.
- Risk score or risk category.
- Repayment history or warning indicators.
- Reasons for the assigned risk category.
- Recommended analyst action.

### 4. AI-Generated Explanation

**Filename:** `04-ai-explanation.png`

Capture the AI explanation section showing:

- Selected borrower information.
- Risk assessment summary.
- Explanation of detected warning indicators.
- Recommended actions.
- AI explanation source (Anthropic API, or Rule-Based Fallback).

### 5. Missed EMI Simulation

**Filename:** `05-missed-emi-simulation.png`

Capture the application showing:

- Original borrower risk category.
- Simulated missed repayment.
- Updated risk category or score.
- Newly generated warning indicators.
- Recommended action after simulation.

### 6. Borrower Login Page

**Filename:** `06-borrower-login.png`

Capture the actual borrower sign-in page showing (where present):

- Application name and branding.
- Borrower login form.
- Email and password fields.
- Login button.
- Navigation or option to access the analyst login page, if available.

### 7. Borrower Self-Service Dashboard

**Filename:** `07-borrower-self-view.png`

Capture the borrower dashboard showing:

- Borrower's own loan information.
- Personal repayment information.
- Personal risk status, if available.
- Relevant alerts or explanations.

Ensure that information belonging to other borrowers is not visible.

## Screenshot Capture Instructions

1. Start the backend application.
2. Start the Angular frontend application.
3. Open the application in a browser.
4. Capture the analyst login page.
5. Capture the borrower login page.
6. Log in as an analyst and capture the analyst dashboard and borrower details.
7. Capture the AI explanation and missed EMI simulation.
8. Log out and log in as a borrower.
9. Capture the borrower dashboard.
10. Save all screenshots in this directory using the filenames listed above.

## Directory Structure

```text
docs/
└── screenshots/
    ├── README.md
    ├── 01-analyst-login.png
    ├── 02-borrower-login.png
    ├── 03-analyst-portfolio.png
    ├── 04-borrower-risk-detail.png
    ├── 05-ai-explanation.png
    ├── 06-missed-emi-simulation.png
    └── 07-borrower-self-view.png
```

## Notes

- Capture screenshots from the running application.
- Use realistic demonstration data.
- Never expose API keys, passwords, JWT tokens, or real customer information.
- Do not create screenshots for features that are not implemented.
- Screenshots should be clear and readable.
