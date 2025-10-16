import { useMemo, useState } from "react";
import { Topic } from "@/lib/nlp";
import { Button } from "@/components/ui/button";

export default function TopTopicsPanel({ topics, selected, onSelect }: { topics: Topic[]; selected?: string | null; onSelect?: (key: string)=>void; }) {
  const [internal, setInternal] = useState<string | null>(null);
  const active = selected ?? internal ?? (topics[0]?.key || null);
  const current = useMemo(()=> topics.find(t=>t.key === active) || topics[0] || null, [topics, active]);

  function choose(k: string) { setInternal(k); onSelect?.(k); }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {topics.map(t => (
          <Button key={t.key} size="sm" variant={t.key === active ? "default" : "outline"} onClick={()=>choose(t.key)}>
            {t.key}
          </Button>
        ))}
      </div>
      {current ? (
        <div className="rounded-lg border p-3 bg-accent/40">
          <div className="flex items-center justify-between">
            <div className="font-semibold">{current.key}</div>
            <div className="text-xs text-muted-foreground">{Math.round(current.weight*100)}% share</div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {current.terms.slice(0,8).map((x)=> (
              <span key={x.term} className="text-xs rounded-full bg-background border px-2 py-1">{x.term}</span>
            ))}
          </div>
          <div className="mt-3 h-2 w-full rounded bg-background">
            <div className="h-full rounded bg-[hsl(var(--brand-from))]" style={{ width: `${Math.min(100, Math.max(6, Math.round(current.weight*100))) }%` }} />
          </div>
        </div>
      ) : (
        <div className="text-sm text-muted-foreground">No topics yet.</div>
      )}
    </div>
  );
}
