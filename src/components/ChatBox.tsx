"use client";
import { useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
const SUGGESTIONS = ["Why is my weakest subject low?", "What should I study this week?", "Am I improving?", "How does my attendance affect my marks?"];

export default function ChatBox({ studentId, name }: { studentId: string; name: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text.trim() }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, messages: next }) });
      const reader = res.body?.getReader();
      const dec = new TextDecoder();
      let acc = "";
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs([...next, { role: "assistant", content: acc }]);
        box.current?.scrollTo({ top: box.current.scrollHeight });
      }
    } catch {
      setMsgs([...next, { role: "assistant", content: "Something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="card-head"><h2>Ask about {name.split(" ")[0]}&apos;s performance</h2><span className="badge b-info">AI chatbot</span></div>
      <div className="chat" ref={box}>
        {msgs.length === 0 ? <div className="note">Answers are grounded in this student&apos;s computed data only.</div> : null}
        {msgs.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.content || (busy ? "…" : "")}</div>)}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {msgs.length === 0 && SUGGESTIONS.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
      </div>
      <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input style={{ flex: 1, minWidth: 0 }} placeholder="Ask a question…" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn btn-primary" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
