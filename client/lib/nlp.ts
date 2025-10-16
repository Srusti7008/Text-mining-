export type FeedbackItem = {
  id: string;
  text: string;
  date?: string | Date | null;
  rating?: number | null;
  source?: string | null;
};

export type SentimentScore = {
  score: number; // -1 .. 1
  magnitude: number; // 0 .. 1
  label: "negative" | "neutral" | "positive";
};

export type Topic = {
  key: string; // topic id/label
  terms: { term: string; weight: number }[];
  weight: number;
};

export type AnalysisResult = {
  sentimentByDate: { date: string; score: number; count: number }[];
  overallSentiment: SentimentScore;
  topics: Topic[];
  keywords: { term: string; score: number }[];
};

// Basic english stopwords
const STOPWORDS = new Set(
  [
    "a","an","the","and","or","but","if","then","else","when","at","by","for","in","of","on","to","up","with","as","is","it","this","that","these","those","are","was","were","be","been","being","i","you","he","she","they","them","we","our","your","from","so","not","no","very","can","could","should","would","do","did","does","have","has","had","will","just","about","into","out","over","after","before","than","too","also","more","most","other","some","such","only","own","same","s","t","don","now","because","why","how"
  ]
);

// Tiny sentiment lexicon
const POSITIVE = new Set(["good","great","excellent","amazing","love","loved","awesome","fast","friendly","easy","nice","quick","helpful","happy","satisfied","recommend","best","fantastic","perfect"]);
const NEGATIVE = new Set(["bad","terrible","awful","hate","hated","slow","rude","hard","difficult","bug","bugs","broken","issue","issues","problem","problems","worst","delay","late","angry","unsatisfied","poor"]);

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u2019']/g, "") // apostrophes
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const norm = normalize(text);
  return norm
    .split(" ")
    .filter((t) => t && !STOPWORDS.has(t) && t.length > 1);
}

export function sentiment(text: string): SentimentScore {
  const tokens = tokenize(text);
  if (tokens.length === 0) return { score: 0, magnitude: 0, label: "neutral" };
  let pos = 0, neg = 0;
  for (const t of tokens) {
    if (POSITIVE.has(t)) pos++;
    if (NEGATIVE.has(t)) neg++;
  }
  const raw = pos - neg;
  const magnitude = Math.min(1, (pos + neg) / Math.max(5, tokens.length));
  const score = Math.max(-1, Math.min(1, raw / Math.max(1, pos + neg)));
  const label: SentimentScore["label"] = score > 0.15 ? "positive" : score < -0.15 ? "negative" : "neutral";
  return { score: Number.isFinite(score) ? score : 0, magnitude, label };
}

function topN<T extends { score: number }>(arr: T[], n: number): T[] {
  return [...arr].sort((a, b) => b.score - a.score).slice(0, n);
}

export function extractKeywords(texts: string[], top = 40) {
  const df = new Map<string, number>();
  for (const text of texts) {
    const set = new Set(tokenize(text));
    for (const t of set) df.set(t, (df.get(t) || 0) + 1);
  }
  const N = texts.length || 1;
  const tfidf = new Map<string, number>();
  for (const text of texts) {
    const tokens = tokenize(text);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    for (const [t, c] of tf) {
      const idf = Math.log(1 + N / (1 + (df.get(t) || 1)));
      tfidf.set(t, (tfidf.get(t) || 0) + (c / tokens.length) * idf);
    }
  }
  const list = [...tfidf.entries()].map(([term, score]) => ({ term, score }));
  return topN(list, top);
}

// Simple topic grouping: group keywords by co-occurrence with bigrams and Jaccard-based merging
export function inferTopics(texts: string[], desired = 6): Topic[] {
  const keywords = extractKeywords(texts, 80);
  const keySet = new Set(keywords.map((k) => k.term));

  const co = new Map<string, Map<string, number>>();
  function bump(a: string, b: string) {
    if (a === b) return;
    const m = co.get(a) || new Map<string, number>();
    m.set(b, (m.get(b) || 0) + 1);
    co.set(a, m);
  }
  for (const text of texts) {
    const tokens = tokenize(text).filter((t) => keySet.has(t));
    const uniq = Array.from(new Set(tokens));
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) bump(uniq[i]!, uniq[j]!);
    }
  }

  // Seed topics with highest scoring keywords
  const seeds = keywords.slice(0, Math.max(desired * 2, 12)).map((k) => k.term);
  const used = new Set<string>();
  const topics: Topic[] = [];

  for (const seed of seeds) {
    if (used.has(seed)) continue;
    const neighbors = co.get(seed);
    const terms: { term: string; weight: number }[] = [{ term: seed, weight: 1 }];
    if (neighbors) {
      for (const [term, weight] of neighbors) {
        if (used.has(term)) continue;
        const w = weight;
        if (w >= 2) terms.push({ term, weight: w });
      }
    }
    if (terms.length >= 2) {
      const total = terms.reduce((s, t) => s + t.weight, 0);
      topics.push({ key: seed, terms: terms.map((t) => ({ ...t, weight: t.weight / total })), weight: total });
      for (const t of terms) used.add(t.term);
    }
  }

  // If not enough topics, fallback to top keywords
  while (topics.length < desired && keywords.length > 0) {
    const k = keywords.shift();
    if (!k || used.has(k.term)) continue;
    topics.push({ key: k.term, terms: [{ term: k.term, weight: 1 }], weight: k.score });
    used.add(k.term);
  }

  // Normalize weights
  const sum = topics.reduce((s, t) => s + t.weight, 0) || 1;
  topics.forEach((t) => (t.weight = t.weight / sum));
  return topics.slice(0, desired);
}

export function analyzeFeedback(items: FeedbackItem[]): AnalysisResult {
  const texts = items.map((i) => i.text).filter(Boolean);
  const sentiments = items.map((i) => sentiment(i.text));
  const avgScore = sentiments.reduce((s, x) => s + x.score, 0) / Math.max(1, sentiments.length);
  const avgMag = sentiments.reduce((s, x) => s + x.magnitude, 0) / Math.max(1, sentiments.length);
  const overall: SentimentScore = {
    score: avgScore,
    magnitude: avgMag,
    label: avgScore > 0.15 ? "positive" : avgScore < -0.15 ? "negative" : "neutral",
  };

  // group by date (day)
  const byDate = new Map<string, { score: number; count: number }>();
  items.forEach((i, idx) => {
    const d = i.date ? new Date(i.date as any) : null;
    const valid = d && !Number.isNaN(d.getTime());
    const key = valid ? new Date(Date.UTC(d!.getUTCFullYear(), d!.getUTCMonth(), d!.getUTCDate())).toISOString().slice(0,10) : "unknown";
    const s = sentiments[idx]!;
    const cur = byDate.get(key) || { score: 0, count: 0 };
    cur.score += s.score;
    cur.count += 1;
    byDate.set(key, cur);
  });
  const sentimentByDate = Array.from(byDate.entries())
    .filter(([k]) => k !== "unknown")
    .map(([date, v]) => ({ date, score: v.score / v.count, count: v.count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const keywords = extractKeywords(texts, 30);
  const topics = inferTopics(texts, 6);
  return { sentimentByDate, overallSentiment: overall, topics, keywords };
}

export function autoDetectFields(row: Record<string, any>) {
  const entries = Object.entries(row);
  const textKey = entries.find(([k]) => /comment|review|text|message|feedback/i.test(k))?.[0] || entries[0]?.[0];
  const dateKey = entries.find(([k]) => /date|time|created|timestamp/i.test(k))?.[0];
  const ratingKey = entries.find(([k]) => /rating|score|stars/i.test(k))?.[0];
  return { textKey, dateKey, ratingKey };
}
