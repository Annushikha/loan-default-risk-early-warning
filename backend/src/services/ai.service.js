import Anthropic from "@anthropic-ai/sdk";

export async function explainRisk(borrower, risk) {
  const fallback = {
    explanation: `${borrower.id} is classified as ${risk.category} with a heuristic score of ${risk.score ?? "unavailable"}. ${risk.signals.join(" ")}`,
    keyReasons: risk.signals,
    recommendedAction: risk.recommendedAction,
    source: "rule-based-fallback",
  };
  if (!process.env.ANTHROPIC_API_KEY || risk.score === null) return fallback;

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
      max_tokens: 350,
      system:
        "You explain precomputed lending risk alerts for human analysts. Use only the supplied facts. Never infer a cause such as job loss. Do not change the score/category or make approval, rejection, or collection decisions. Return valid JSON only with keys explanation, keyReasons (array), recommendedAction. Use concise language.",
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
    const raw = response.content.find((c) => c.type === "text")?.text || "";
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const parsed = JSON.parse(cleaned);
    return {
      explanation: String(parsed.explanation || fallback.explanation),
      keyReasons: Array.isArray(parsed.keyReasons)
        ? parsed.keyReasons.map(String)
        : fallback.keyReasons,
      recommendedAction: risk.recommendedAction,
      source: "claude",
    };
  } catch {
    return fallback;
  }
}
