import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FeedbackItem, autoDetectFields } from "@/lib/nlp";

function parseCSV(text: string): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
  if (lines.length === 0) return rows;
  const headers = splitCSVLine(lines[0]!);
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i]!);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => (row[h] = cols[idx] || ""));
    rows.push(row);
  }
  return rows;
}

function splitCSVLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export default function UploadDropzone({ onItems }: { onItems: (items: FeedbackItem[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0]!;
    try {
      const text = await file.text();
      let rows: Record<string, any>[] = [];
      if (/\.json$/i.test(file.name)) {
        const data = JSON.parse(text);
        rows = Array.isArray(data) ? data : data.data || [];
      } else {
        rows = parseCSV(text);
      }
      const items: FeedbackItem[] = rows
        .map((r, idx) => {
          const { textKey, dateKey, ratingKey } = autoDetectFields(r);
          return {
            id: String(idx + 1),
            text: String(r[textKey!] || ""),
            date: r[dateKey!] || null,
            rating: r[ratingKey!] ? Number(r[ratingKey!]) : null,
            source: file.name,
          };
        })
        .filter((x) => x.text && x.text.length > 0);
      onItems(items);
    } catch (err) {
      console.error("Upload parse error", err);
      alert("Could not read the file. Please ensure it's a valid CSV (with headers) or JSON array.");
    }
  }, [onItems]);

  return (
    <div
      className="group relative rounded-xl border border-dashed p-6 md:p-8 text-center bg-gradient-to-br from-accent/40 to-background hover:border-[hsl(var(--brand-to))]"
      onDragOver={(e)=>{e.preventDefault();}}
      onDrop={(e)=>{e.preventDefault(); handleFiles(e.dataTransfer.files);}}
    >
      <input ref={inputRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={(e)=>handleFiles(e.target.files)} />
      <div className="space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-gradient-to-br from-[hsl(var(--brand-from))]/20 to-[hsl(var(--brand-to))]/20 grid place-items-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-[hsl(var(--brand-to))]"><path d="M12 16V4m0 12l-4-4m4 4l4-4M6 20h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <p className="text-sm text-muted-foreground">Drag & drop a CSV/JSON with customer feedback, or use demo data</p>
        <div className="flex items-center justify-center gap-3">
          <Button onClick={() => inputRef.current?.click()}>Upload file</Button>
          <Button variant="outline" onClick={async ()=>{
            const res = await fetch("/demo-feedback.json");
            const data = await res.json();
            const items: FeedbackItem[] = data.map((d: any, i: number) => ({ id: String(i+1), text: d.text, date: d.date, rating: d.rating ?? null, source: "demo" }));
            onItems(items);
          }}>Use demo data</Button>
        </div>
      </div>
    </div>
  );
}
