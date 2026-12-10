import test from "node:test";
import assert from "node:assert/strict";
import { analyzeBorrower } from "../src/services/risk.service.js";
import { explainRisk } from "../src/services/ai.service.js";

const base = {
  id: "T001", paymentDelays: [0, 0], failedAutoDebits30d: 0,
  incomeCurrent: 50000, incomePrevious: 50000, utilization: 20,
  partialPaymentsMissed: 0,
};

test("low-risk borrower receives a Low category and routine action", () => {
  const result = analyzeBorrower(base);
  assert.equal(result.score, 0);
  assert.equal(result.category, "Low");
  assert.match(result.recommendedAction, /routine monitoring/i);
});

test("multiple adverse signals increase score and category", () => {
  const result = analyzeBorrower({ ...base, paymentDelays: [8, 18], failedAutoDebits30d: 3, incomeCurrent: 30000, utilization: 95, partialPaymentsMissed: 2 });
  assert.ok(result.score >= 75);
  assert.equal(result.category, "Critical");
  assert.ok(result.signals.length >= 4);
});

test("missing repayment history is insufficient data, not Low risk", () => {
  const result = analyzeBorrower({ ...base, paymentDelays: [] });
  assert.equal(result.score, null);
  assert.equal(result.category, "Insufficient Data");
  assert.equal(result.dataQuality, "insufficient");
});

test("missing income and utilization are disclosed without risk points", () => {
  const result = analyzeBorrower({ ...base, incomeCurrent: null, incomePrevious: null, utilization: null });
  assert.ok(result.signals.some((signal) => /income comparison is unavailable/i.test(signal)));
  assert.ok(result.signals.some((signal) => /utilization data is unavailable/i.test(signal)));
});

test("AI explanation deterministically falls back when API key is absent", async () => {
  const prior = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const risk = analyzeBorrower(base);
  const result = await explainRisk(base, risk);
  assert.equal(result.source, "rule-based-fallback");
  assert.equal(result.recommendedAction, risk.recommendedAction);
  if (prior !== undefined) process.env.ANTHROPIC_API_KEY = prior;
});
