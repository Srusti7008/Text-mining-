import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AnalysisResult, Topic } from "@/lib/nlp";

export default function ChatPanel({ analysis }: { analysis: AnalysisResult | null }) {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([{
    role: "assistant",
    content: "Hi! Upload feedback data and ask me for summaries like 'overall sentiment', 'top topics', or 'trend last 30 days'.",
  }]);
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  function reply(user: string) {
    const a = analysis;
    if (!a) return "Please upload data first.";
    const q = user.toLowerCase();
    if (q.includes("overall") || q.includes("summary") || q.includes("sentiment")) {
      const dir = a.overallSentiment.label;
      const score = a.overallSentiment.score;
      return `Overall sentiment is ${dir} (${(score*100).toFixed(0)}). Top topics: ${a.topics.slice(0,3).map(t=>t.key).join(", ")}.`;
    }
    const m = q.match(/topic\s*:?\s*([a-z0-9\-\s]+)/i);
    if (m) {
      const key = m[1]!.trim();
      const match = a.topics.find(t=>t.key.includes(key) || key.includes(t.key));
      if (match) return describeTopic(match);
    }
    if (q.includes("top") && q.includes("topics")) {
      return a.topics.map(describeTopic).join("\n\n");
    }
    if (q.includes("trend") || q.includes("time")) {
      if (a.sentimentByDate.length === 0) return "No dates in data to compute a trend.";
      const first = a.sentimentByDate[0]!; const last = a.sentimentByDate[a.sentimentByDate.length-1]!;
      const delta = last.score - first.score;
      const arrow = delta > 0.05 ? "upward" : delta < -0.05 ? "downward" : "flat";
      return `Sentiment trend is ${arrow}: ${(first.score*100).toFixed(0)} → ${(last.score*100).toFixed(0)} across ${a.sentimentByDate.length} periods.`;
    }
    return `Here are some insights:\n- Overall: ${a.overallSentiment.label} ${(a.overallSentiment.score*100).toFixed(0)}\n- Top topics: ${a.topics.slice(0,5).map(t=>t.key).join(", ")}`;
  }

  function describeTopic(t: Topic) {
    const terms = t.terms.slice(0,5).map(x=>x.term).join(", ");
    return `Topic '${t.key}' (~${Math.round(t.weight*100)}%): ${terms}`;
  }

  const canSend = input.trim().length > 0;

  async function send(user: string) {
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [...messages, { role: "user", content: user }], analysis }) });
      if (res.ok) {
        const data = await res.json();
        return String(data.content || "");
      }
    } catch {}
    return reply(user);
  }

  return (
    <div className="rounded-xl border p-4 md:p-6 flex flex-col h-[28rem] bg-card" id="chat">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base md:text-lg font-semibold">LLM Assistant</h3>
        <div className="text-xs text-muted-foreground">Data-aware chat</div>
      </div>
      <div ref={listRef} className="flex-1 overflow-auto space-y-3 pr-1">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <div className={"inline-block max-w-[90%] rounded-lg px-3 py-2 " + (m.role === "user" ? "bg-[hsl(var(--brand-from))] text-white" : "bg-accent")}>{m.content}</div>
          </div>
        ))}
      </div>
      <form className="mt-3 flex items-center gap-2" onSubmit={async (e)=>{e.preventDefault(); if(!canSend) return; const user = input.trim(); setInput(""); setMessages((msgs)=>[...msgs,{role:"user", content:user}]); const ans = await send(user); setMessages((msgs)=>[...msgs,{role:"assistant", content: ans}]); listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }}>
        <input value={input} onChange={(e)=>setInput(e.target.value)} placeholder="Ask for summaries or deep dives..." className="flex-1 h-10 rounded-md border px-3 text-sm bg-background" />
        <Button type="submit" disabled={!canSend}>Send</Button>
      </form>
    </div>
  );
}
