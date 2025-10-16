import { useEffect, useMemo, useState } from "react";
import UploadDropzone from "@/components/analytics/UploadDropzone";
import SentimentTrendChart from "@/components/analytics/SentimentTrendChart";
import TopicDistributionChart from "@/components/analytics/TopicDistributionChart";
import TopTopicsPanel from "@/components/analytics/TopTopicsPanel";
import TopicCloud from "@/components/analytics/TopicCloud";
import ChatPanel from "@/components/analytics/ChatPanel";
import { AnalysisResult, FeedbackItem, analyzeFeedback } from "@/lib/nlp";
import { Button } from "@/components/ui/button";

export default function Index() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);

  useEffect(() => {
    if (!items.length) { setAnalysis(null); return; }
    (async () => {
      try {
        const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
        if (res.ok) {
          const data = (await res.json()) as AnalysisResult;
          setAnalysis(data);
          return;
        }
      } catch {}
      setAnalysis(analyzeFeedback(items));
    })();
  }, [items]);

  return (
    <div className="bg-gradient-to-b from-background via-background to-background/40">
      {/* Hero */}
      <section className="container pt-16 pb-10 md:pt-24 md:pb-12" id="features">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--brand-to))]"></span>
              NLP + Topic Modeling + LLM Chat
            </div>
            <h1 className="mt-4 text-3xl md:text-5xl font-extrabold tracking-tight">
              Text Mining and Topic Modeling for Customer Feedback
            </h1>
            <p className="mt-4 text-muted-foreground max-w-prose">
              Upload reviews, survey responses, or complaint logs. Extract key topics, sentiments, and trends. Explore insights with an LLM-powered chat.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <a href="#upload">Upload your data</a>
              </Button>
              <Button asChild variant="outline">
                <a href="#analytics">View analytics</a>
              </Button>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-6 -z-10 bg-gradient-to-br from-[hsl(var(--brand-from))]/20 to-[hsl(var(--brand-to))]/10 rounded-2xl blur-xl" />
            <div className="rounded-2xl border bg-card p-4 md:p-6 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-gradient-to-br from-[hsl(var(--brand-from))] to-[hsl(var(--brand-to))] p-4 text-white">
                  <div className="text-xs opacity-80">Overall sentiment</div>
                  <div className="mt-2 text-3xl font-bold">{analysis ? (analysis.overallSentiment.label) : "--"}</div>
                </div>
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-muted-foreground">Topics</div>
                  <div className="mt-2 text-2xl font-semibold">{analysis ? analysis.topics.length : 0}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-foreground mb-2">Trend</div>
                  <div className="h-24 rounded-lg border bg-accent/40" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upload */}
      <section id="upload" className="container pb-12 md:pb-16">
        <UploadDropzone onItems={setItems} />
        {items.length > 0 && (
          <div className="mt-3 text-xs text-muted-foreground">Loaded {items.length} feedback items</div>
        )}
      </section>

      {/* Analytics */}
      <section id="analytics" className="container pb-16 space-y-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border bg-card p-4 md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base md:text-lg font-semibold">Sentiment over time</h3>
              <div className="text-xs text-muted-foreground">Average polarity (−1..1)</div>
            </div>
            {analysis && analysis.sentimentByDate.length > 0 ? (
              <SentimentTrendChart data={analysis.sentimentByDate} />
            ) : (
              <div className="text-sm text-muted-foreground">Upload data with dates to see the trend.</div>
            )}
          </div>
          <div className="rounded-xl border bg-card p-4 md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base md:text-lg font-semibold">Top topics</h3>
              <div className="text-xs text-muted-foreground">Weighted share</div>
            </div>
            {analysis ? (
              <div className="space-y-4">
                <TopicDistributionChart data={analysis.topics.map(t=>({ name: t.key, value: Number((t.weight).toFixed(3)) }))} />
                <TopTopicsPanel topics={analysis.topics} selected={selectedTopic ?? undefined} onSelect={setSelectedTopic} />
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Topics will appear after analysis.</div>
            )}
          </div>
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="rounded-xl border bg-card p-4 md:p-6 lg:col-span-2">
            <h3 className="text-base md:text-lg font-semibold mb-3">Topic cloud</h3>
            {analysis ? (
              <TopicCloud topics={analysis.topics} selected={selectedTopic ?? undefined} onSelect={setSelectedTopic} />
            ) : (
              <div className="text-sm text-muted-foreground">Upload data to see topic clusters.</div>
            )}
          </div>
          <ChatPanel analysis={analysis} />
        </div>
      </section>
    </div>
  );
}
