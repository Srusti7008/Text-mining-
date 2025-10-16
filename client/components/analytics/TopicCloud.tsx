import { Topic } from "@/lib/nlp";

export default function TopicCloud({ topics, selected, onSelect }: { topics: Topic[]; selected?: string | null; onSelect?: (key: string)=>void }) {
  return (
    <div className="flex flex-wrap gap-3">
      {topics.map((t) => {
        const isActive = selected ? t.key === selected : false;
        return (
          <button key={t.key} onClick={()=>onSelect?.(t.key)} className={`rounded-full border px-3 py-1 transition-colors ${isActive ? "bg-[hsl(var(--brand-to))] text-white" : "bg-accent/40 hover:bg-accent"}`}>
            <span className="font-semibold" style={{ fontSize: `${Math.max(0.9, 0.9 + t.weight * 1.6)}rem` }}>{t.key}</span>
            <span className={`ml-2 text-xs ${isActive ? "text-white/80" : "text-muted-foreground"}`}>{Math.round(t.weight * 100)}%</span>
          </button>
        );
      })}
    </div>
  );
}
