export async function explainRisk(borrower, risk) {
  const fallback = {
    explanation: `${borrower.id} is classified as ${risk.category} with a heuristic score of ${risk.score ?? "unavailable"}. ${risk.signals.join(" ")}`,
    keyReasons: risk.signals,
    recommendedAction: risk.recommendedAction,
    source: "rule-based-fallback",
  };
  if (
    !process.env.ANTHROPIC_API_KEY ||
    risk.score === null ||
    !risk.signals.length
  )
    return fallback;

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      timeout: 10000,
      maxRetries: 0,
    });
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
      max_tokens: 300,
      system:
        'Explain this precomputed lending risk assessment to a human analyst. Use ONLY the supplied risk category, score, signals and action. Do not infer causes, invent facts, add signals, or make lending/collection decisions. Return JSON only: {"explanation":string,"keyReasons":string[]}. Keep explanation concise.',
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            borrowerId: borrower.id,
            riskScore: risk.score,
            riskCategory: risk.category,
            detectedSignals: risk.signals,
            permittedAction: risk.recommendedAction,
          }),
        },
      ],
    });
    const raw =
      response.content.find((part) => part.type === "text")?.text || "";
    const parsed = JSON.parse(
      raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""),
    );
    const explanation =
      typeof parsed.explanation === "string" ? parsed.explanation.trim() : "";
    const keyReasons = Array.isArray(parsed.keyReasons)
      ? parsed.keyReasons.filter(
          (reason) =>
            typeof reason === "string" && risk.signals.includes(reason),
        )
      : [];
    // Reject empty, oversized, or ungrounded output; never let the model change the action.
    if (!explanation || explanation.length > 700 || keyReasons.length === 0)
      return fallback;
    return {
      explanation,
      keyReasons,
      recommendedAction: risk.recommendedAction,
      source: "claude",
    };
  } catch {
    return fallback;
  }
}
