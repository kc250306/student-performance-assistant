"use client";
import { useState } from "react";

export default function ImportForm({ supabase }: { supabase: boolean }) {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  async function onFile(file: File) {
    setBusy(true); setResult(null);
    const res = await fetch("/api/import", { method: "POST", body: await file.text() });
    setResult(await res.json());
    setBusy(false);
  }
  return (
    <div>
      <input type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      {busy ? <p className="small muted"><span className="spinner" /> Importing…</p> : null}
      {!supabase ? <p className="small muted" style={{ marginTop: 8 }}>Supabase is not connected, so files are validated but not saved.</p> : null}
      {result ? (
        <div className="note" style={{ marginTop: 8 }}>
          <p>{result.saved ? "Saved to Supabase." : String(result.note ?? result.error ?? "Not saved.")}</p>
          <p>{String(result.students ?? 0)} students, {String(result.assessments ?? 0)} assessment records, {String(result.topicScores ?? 0)} topic scores.</p>
          {Array.isArray(result.errors) && result.errors.length ? <ul className="list">{(result.errors as string[]).map((e, i) => <li key={i}>{e}</li>)}</ul> : null}
        </div>
      ) : null}
    </div>
  );
}
