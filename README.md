# Loan Default Risk Early Warning System Fintech Lending AI

A SSE - Loan Default Risk Early Warning System using Angular + Node + Express + mock JSON data + Claude API.

## 1. Architecture

`Mock borrower records -> Express risk service -> REST API -> Angular dashboard`

## 2. Requirements

- Node.js 20+
- Angular CLI 20

## 3. Run the backend

```bash
cd backend
npm install
npm run dev
```

```bash
.env
ANTHROPIC_API_KEY=
```

Add claude API KEY

Backend: http://localhost:3000  
Health check: http://localhost:3000/api/health

## 4. Create and run the Angular frontend

From the project root:

```bash
cd frontend-app
npm start
```

Open http://localhost:4200.

## 5. Demo credentials

| Role      | Email             | Password |
| --------- | ----------------- | -------- |
| Analyst 1 | analyst@test.com  | demo123  |
| Analyst 2 | analyst2@test.com | demo123  |
| Borrower  | borrower@test.com | demo123  |

Analyst 1 and Analyst 2 see only their assigned borrowers. The borrower account can retrieve only B123 via the API; the supplied UI is analyst-focused.

## 6. API summary

All endpoints except health and login require `Authorization: Bearer <token>`.

| Method | Endpoint                                 | Access                    | Purpose                          |
| ------ | ---------------------------------------- | ------------------------- | -------------------------------- |
| GET    | `/api/health`                            | Public                    | Health check                     |
| POST   | `/api/auth/login`                        | Public                    | Demo login                       |
| GET    | `/api/borrowers`                         | Analyst                   | Assigned borrower list with risk |
| GET    | `/api/borrowers/:id`                     | Owner or assigned analyst | Borrower details                 |
| GET    | `/api/dashboard/summary`                 | Analyst                   | Portfolio counts                 |
| GET    | `/api/borrowers/:id/explanation`         | Owner or assigned analyst | Grounded explanation             |
| POST   | `/api/borrowers/:id/simulate-missed-emi` | Assigned analyst          | Non-persistent scenario          |
