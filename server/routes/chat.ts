import { RequestHandler } from "express";
import { type AnalysisResult, type Topic } from "../lib/nlp";

function localReply(prompt: string, analysis: AnalysisResult | null): string {
  if (!analysis) return "Please upload data and run analysis first.";
  const q = prompt.toLowerCase();
  if (q.includes("overall") || q.includes("summary") || q.includes("sentiment")) {
    const dir = analysis.overallSentiment.label;
    const score = analysis.overallSentiment.score;
    return `Overall sentiment is ${dir} (${(score*100).toFixed(0)}). Top topics: ${analysis.topics.slice(0,3).map(t=>t.key).join(", ")}.`;
  }
  const m = q.match(/topic\s*:?\s*([a-z0-9\-\s]+)/i);
  if (m) {
    const key = m[1]!.trim();
    const match = analysis.topics.find(t=>t.key.includes(key) || key.includes(t.key));
    if (match) return describeTopic(match);
  }
  if (q.includes("top") && q.includes("topics")) {
    return analysis.topics.map(describeTopic).join("\n\n");
  }
  if (q.includes("trend") || q.includes("time")) {
    if (analysis.sentimentByDate.length === 0) return "No dates in data to compute a trend.";
    const first = analysis.sentimentByDate[0]!; const last = analysis.sentimentByDate[analysis.sentimentByDate.length-1]!;
    const delta = last.score - first.score;
    const arrow = delta > 0.05 ? "upward" : delta < -0.05 ? "downward" : "flat";
    return `Sentiment trend is ${arrow}: ${(first.score*100).toFixed(0)} → ${(last.score*100).toFixed(0)} across ${analysis.sentimentByDate.length} periods.`;
  }
  return `Here are some insights:\n- Overall: ${analysis.overallSentiment.label} ${(analysis.overallSentiment.score*100).toFixed(0)}\n- Top topics: ${analysis.topics.slice(0,5).map(t=>t.key).join(", ")}`;
}

function describeTopic(t: Topic) {
  const terms = t.terms.slice(0,5).map(x=>x.term).join(", ");
  return `Topic '${t.key}' (~${Math.round(t.weight*100)}%): ${terms}`;
}

export const handleChat: RequestHandler = async (req, res) => {
  const messages = (req.body?.messages || []) as { role: "user"|"assistant"|"system"; content: string }[];
  const analysis = (req.body?.analysis || null) as AnalysisResult | null;

  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    const user = messages.slice().reverse().find(m=>m.role === "user")?.content || "";
    return res.json({ content: localReply(user, analysis) });
  }

  try {
    const sys = `You are a helpful analytics assistant. You receive an analysis of customer feedback with topics, keywords, sentiment over time. Answer concisely with clear bullet points when appropriate.`;
    const context = `ANALYSIS\n${JSON.stringify(analysis).slice(0, 12000)}`;
    const payload = {
      model,
      messages: [
        { role: "system", content: sys },
        { role: "system", content: context },
        ...messages,
      ],
      temperature: 0.2,
    } as const;

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(200).json({ content: localReply(messages[messages.length-1]?.content || "", analysis), note: "LLM fallback", error: txt.slice(0,500) });
    }
    const data = await r.json();
    const content = data.choices?.[0]?.message?.content || localReply(messages[messages.length-1]?.content || "", analysis);
    return res.json({ content });
  } catch (e: any) {
    return res.status(200).json({ content: localReply(messages[messages.length-1]?.content || "", analysis), note: "LLM error fallback" });
  }
};
