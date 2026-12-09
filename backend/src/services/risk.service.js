const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, n));

export function analyzeBorrower(b) {
  const signals = [];
  let score = 0;
  const delays = Array.isArray(b.paymentDelays) ? b.paymentDelays : [];
  const historyAvailable = delays.length > 0;

  if (!historyAvailable) {
    return {
      borrowerId: b.id,
      score: null,
      category: "Insufficient Data",
      severity: "info",
      signals: ["Repayment history is unavailable."],
      recommendedAction:
        "Request or wait for sufficient repayment history before assigning a risk category.",
      dataQuality: "insufficient",
      assessedAt: new Date().toISOString(),
    };
  }

  const recent = delays.slice(-2);
  const maxDelay = Math.max(...delays);
  const increasingTrend = recent.length === 2 && recent[1] > recent[0];

  if (maxDelay >= 15) {
    score += 20;
    signals.push(`Recent repayment delay reached ${maxDelay} days.`);
  } else if (maxDelay >= 7) {
    score += 12;
    signals.push(`Repayment delay reached ${maxDelay} days.`);
  } else if (maxDelay >= 3) {
    score += 6;
    signals.push(`A repayment delay of ${maxDelay} days was recorded.`);
  }

  if (increasingTrend) {
    score += 15;
    signals.push("The two most recent recorded payment delays are increasing.");
  }

  const failed = Number.isFinite(b.failedAutoDebits30d)
    ? b.failedAutoDebits30d
    : null;
  if (failed !== null && failed >= 3) {
    score += 20;
    signals.push(`${failed} auto-debit attempts failed in the last 30 days.`);
  } else if (failed !== null && failed >= 1) {
    score += 10;
    signals.push(`${failed} auto-debit attempt(s) failed in the last 30 days.`);
  }

  if (b.incomeCurrent != null && b.incomePrevious > 0) {
    const drop = (b.incomePrevious - b.incomeCurrent) / b.incomePrevious;
    if (drop >= 0.3) {
      score += 20;
      signals.push(
        `Recorded income inflows decreased by ${Math.round(drop * 100)}% versus the previous period.`,
      );
    } else if (drop >= 0.15) {
      score += 10;
      signals.push(
        `Recorded income inflows decreased by ${Math.round(drop * 100)}% versus the previous period.`,
      );
    }
  } else {
    signals.push(
      "Income comparison is unavailable; no income-risk points were added.",
    );
  }

  if (b.utilization != null) {
    if (b.utilization >= 90) {
      score += 15;
      signals.push(`Credit utilization is ${b.utilization}%.`);
    } else if (b.utilization >= 75) {
      score += 10;
      signals.push(`Credit utilization is ${b.utilization}%.`);
    }
  } else {
    signals.push("Credit utilization data is unavailable.");
  }

  const partial = Number.isFinite(b.partialPaymentsMissed)
    ? b.partialPaymentsMissed
    : null;
  if (partial !== null && partial >= 2) {
    score += 10;
    signals.push(
      `${partial} partial payment(s) were missed in the monitored period.`,
    );
  } else if (partial === 1) {
    score += 5;
    signals.push("One partial payment was missed in the monitored period.");
  }

  score = clamp(score);
  const category =
    score >= 75
      ? "Critical"
      : score >= 50
        ? "High Risk"
        : score >= 25
          ? "Watchlist"
          : "Low";
  const recommendedAction =
    category === "Critical"
      ? "Prioritize a human analyst review and contact the borrower to discuss an affordable repayment arrangement."
      : category === "High Risk"
        ? "Arrange a proactive call and assess whether a payment plan is appropriate."
        : category === "Watchlist"
          ? "Send a soft reminder and monitor repayment and cash-flow signals."
          : "Continue routine monitoring and send the standard EMI reminder.";

  return {
    borrowerId: b.id,
    score,
    category,
    severity:
      category === "Critical" || category === "High Risk"
        ? "high"
        : category === "Watchlist"
          ? "medium"
          : "low",
    signals,
    recommendedAction,
    dataQuality: "available",
    assumptions: [
      "Heuristic score, not a probability of default.",
      "Only available signals contribute; missing values are not treated as zero-risk evidence.",
    ],
    assessedAt: new Date().toISOString(),
  };
}
