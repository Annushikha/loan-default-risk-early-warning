import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import borrowers from "./data/borrowers.js";
import { analyzeBorrower } from "./services/risk.service.js";
import { explainRisk } from "./services/ai.service.js";
import {
  authenticate,
  requireAnalyst,
  canAccessBorrower,
} from "./middleware/auth.js";

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:4200")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error(
    "JWT_SECRET must be set to a random value of at least 32 characters. See .env.example.",
  );
}

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      return callback(new Error("Origin not allowed by CORS"));
    },
  }),
);
app.use(express.json({ limit: "32kb" }));

// Small in-memory login throttle suitable for this single-process prototype only.
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
function loginThrottle(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const current = loginAttempts.get(key);
  if (
    current &&
    now - current.startedAt < LOGIN_WINDOW_MS &&
    current.count >= LOGIN_MAX_ATTEMPTS
  ) {
    return res
      .status(429)
      .json({ error: "Too many login attempts. Try again later." });
  }
  if (!current || now - current.startedAt >= LOGIN_WINDOW_MS)
    loginAttempts.set(key, { startedAt: now, count: 1 });
  else current.count += 1;
  next();
}

const riskFor = (borrower) => analyzeBorrower(borrower);
const visibleBorrowers = (user) =>
  user.role === "analyst"
    ? borrowers.filter((b) => b.assignedAnalyst === user.sub)
    : borrowers.filter((b) => b.id === user.borrowerId);
// Do not expose internal assignment metadata or raw transaction-level records in list/detail APIs.
const borrowerView = (b) => ({
  id: b.id,
  name: b.name,
  loanAmount: b.loanAmount,
  emiAmount: b.emiAmount,
  outstandingBalance: b.outstandingBalance,
  nextDueDate: b.nextDueDate,
  risk: riskFor(b),
});

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "loan-risk-api" }),
);

app.post("/api/auth/login", loginThrottle, (req, res) => {
  const { email, password } = req.body || {};
  const users = {
    "analyst@test.com": {
      password: process.env.DEMO_PASSWORD || "demo123",
      role: "analyst",
      sub: "analyst1",
    },
    "analyst2@test.com": {
      password: process.env.DEMO_PASSWORD || "demo123",
      role: "analyst",
      sub: "analyst2",
    },
    "borrower@test.com": {
      password: process.env.DEMO_PASSWORD || "demo123",
      role: "borrower",
      sub: "B123",
      borrowerId: "B123",
    },
  };
  const user = users[email];
  if (!user || typeof password !== "string" || user.password !== password) {
    return res.status(401).json({ error: "Invalid demo credentials" });
  }
  const token = jwt.sign(
    { role: user.role, sub: user.sub, borrowerId: user.borrowerId },
    JWT_SECRET,
    { expiresIn: "2h", issuer: "loan-risk-demo", audience: "loan-risk-ui" },
  );
  return res.json({ token, user: { role: user.role, id: user.sub, email } });
});

app.use("/api", authenticate);
app.get("/api/borrowers", requireAnalyst, (req, res) => {
  const rows = visibleBorrowers(req.user).map(borrowerView);
  rows.sort((a, b) => (b.risk.score ?? -1) - (a.risk.score ?? -1));
  res.json(rows);
});
app.get("/api/borrowers/:id", canAccessBorrower, (req, res) => {
  const b = borrowers.find((x) => x.id === req.params.id);
  if (!b || (req.user.role === "analyst" && b.assignedAnalyst !== req.user.sub))
    return res.status(404).json({ error: "Borrower not found" });
  return res.json(borrowerView(b));
});
app.get("/api/dashboard/summary", requireAnalyst, (req, res) => {
  const rows = visibleBorrowers(req.user).map(riskFor);
  const count = (category) =>
    rows.filter((r) => r.category === category).length;
  res.json({
    total: rows.length,
    low: count("Low"),
    watchlist: count("Watchlist"),
    highRisk: count("High Risk"),
    critical: count("Critical"),
    insufficientData: count("Insufficient Data"),
  });
});
app.get("/api/alerts", requireAnalyst, (req, res) => {
  res.json(
    visibleBorrowers(req.user)
      .map((b) => ({
        borrowerId: b.id,
        borrowerName: b.name,
        risk: riskFor(b),
      }))
      .filter((x) =>
        ["Watchlist", "High Risk", "Critical"].includes(x.risk.category),
      )
      .sort((a, b) => (b.risk.score ?? -1) - (a.risk.score ?? -1)),
  );
});
app.get(
  "/api/borrowers/:id/explanation",
  canAccessBorrower,
  async (req, res, next) => {
    try {
      const b = borrowers.find((x) => x.id === req.params.id);
      if (
        !b ||
        (req.user.role === "analyst" && b.assignedAnalyst !== req.user.sub)
      )
        return res.status(404).json({ error: "Borrower not found" });
      const risk = riskFor(b);
      return res.json({
        borrowerId: b.id,
        risk,
        ...(await explainRisk(b, risk)),
      });
    } catch (error) {
      return next(error);
    }
  },
);
app.post(
  "/api/borrowers/:id/simulate-missed-emi",
  requireAnalyst,
  (req, res) => {
    const b = borrowers.find(
      (x) => x.id === req.params.id && x.assignedAnalyst === req.user.sub,
    );
    if (!b) return res.status(404).json({ error: "Borrower not found" });
    const simulated = {
      ...b,
      paymentDelays: [
        ...(b.paymentDelays || []),
        ((b.paymentDelays || []).at(-1) || 0) + 7,
      ],
    };
    res.json({
      message: "Scenario only; original borrower data was not changed.",
      before: riskFor(b),
      after: riskFor(simulated),
    });
  },
);
app.use((req, res) => res.status(404).json({ error: "Endpoint not found" }));
app.use((err, _req, res, _next) => {
  if (err.message === "Origin not allowed by CORS")
    return res.status(403).json({ error: "Origin not allowed" });
  console.error("Request failed:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

export default app;
if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () =>
    console.log(`Loan Risk API running at http://localhost:${port}`),
  );
}
