import express from "express";
import cors from "cors";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import borrowers from "./data/borrowers.js";
import { analyzeBorrower } from "./services/risk.service.js";
import { explainRisk } from "./services/ai.service.js";
import {
  authenticate,
  requireAnalyst,
  canAccessBorrower,
} from "./middleware/auth.js";

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be present");
}

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:4200" }));
app.use(express.json());

const PORT = process.env.PORT || 5000;

const riskFor = (b) => analyzeBorrower(b);
const visibleBorrowers = (user) =>
  user.role === "analyst"
    ? borrowers.filter((b) => b.assignedAnalyst === user.sub)
    : borrowers.filter((b) => b.id === user.borrowerId);

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "loan-risk-api" }),
);

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const users = {
    "analyst@test.com": {
      password: "demo123",
      role: "analyst",
      sub: "analyst1",
    },
    "analyst2@test.com": {
      password: "demo123",
      role: "analyst",
      sub: "analyst2",
    },
    "borrower@test.com": {
      password: "demo123",
      role: "borrower",
      sub: "B123",
      borrowerId: "B123",
    },
  };
  const user = users[email];
  if (!user || user.password !== password)
    return res.status(401).json({ error: "Invalid demo credentials" });
  const token = jwt.sign(
    { role: user.role, sub: user.sub, borrowerId: user.borrowerId },
    process.env.JWT_SECRET,
    { expiresIn: "2h" },
  );
  res.json({ token, user: { role: user.role, id: user.sub, email } });
});

app.use("/api", authenticate);

app.get("/api/borrowers", requireAnalyst, (req, res) => {
  const rows = visibleBorrowers(req.user).map((b) => ({
    ...b,
    risk: riskFor(b),
  }));
  rows.sort((a, b) => (b.risk.score ?? -1) - (a.risk.score ?? -1));
  res.json(rows);
});

app.get("/api/borrowers/:id", canAccessBorrower, (req, res) => {
  const b = borrowers.find((x) => x.id === req.params.id);
  if (!b || (req.user.role === "analyst" && b.assignedAnalyst !== req.user.sub))
    return res.status(404).json({ error: "Borrower not found" });
  res.json({ ...b, risk: riskFor(b) });
});

app.get("/api/dashboard/summary", requireAnalyst, (req, res) => {
  const rows = visibleBorrowers(req.user).map((b) => riskFor(b));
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
  const alerts = visibleBorrowers(req.user)
    .map((b) => ({ borrowerId: b.id, borrowerName: b.name, risk: riskFor(b) }))
    .filter((x) =>
      ["Watchlist", "High Risk", "Critical"].includes(x.risk.category),
    )
    .sort((a, b) => b.risk.score - a.risk.score);
  res.json(alerts);
});

app.get(
  "/api/borrowers/:id/explanation",
  canAccessBorrower,
  async (req, res) => {
    const b = borrowers.find((x) => x.id === req.params.id);
    if (
      !b ||
      (req.user.role === "analyst" && b.assignedAnalyst !== req.user.sub)
    )
      return res.status(404).json({ error: "Borrower not found" });
    const risk = riskFor(b);
    res.json({ borrowerId: b.id, risk, ...(await explainRisk(b, risk)) });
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
      paymentDelays: [...b.paymentDelays, (b.paymentDelays.at(-1) || 0) + 7],
    };
    res.json({
      message: "Scenario only; original borrower data was not changed.",
      before: riskFor(b),
      after: riskFor(simulated),
    });
  },
);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});
const port = process.env.PORT || 3000;
app.listen(port, () =>
  console.log(`Loan Risk API running at http://localhost:${port}`),
);
