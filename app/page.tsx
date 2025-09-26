// app/page.tsx
"use client";

import * as React from "react";

type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolResults?: any[] | null;
};

export default function Page() {
  const [messages, setMessages] = React.useState<Msg[]>([]);
  const [input, setInput] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Msg = { id: crypto.randomUUID(), role: "user", content: trimmed };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map(m => ({ role: m.role, content: m.content })) })
      });
      if (!res.ok) throw new Error(await res.text());

      const data: { text: string; toolResults?: any[] | null } = await res.json();
      const assistantMsg: Msg = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.text ?? "",
        toolResults: data.toolResults ?? null
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: `⚠️ ${err?.message || String(err)}` }
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main style={styles.main}>
      <header style={styles.header}>
        <h1 style={styles.title}> vercel ai </h1>
      </header>

      <section style={styles.chatBox}>
        {messages.map(m => (
          <div key={m.id} style={m.role === "user" ? styles.userMsg : styles.assistantMsg}>
            <div style={styles.role}>{m.role.toUpperCase()}</div>
            <div
              style={{
                ...styles.bubble,
                ...(m.role === "user" ? styles.userBubble : styles.assistantBubble)
              }}
            >
              {m.content}
            </div>
            {m.toolResults?.length ? (
              <pre style={styles.toolResult}>{JSON.stringify(m.toolResults, null, 2)}</pre>
            ) : null}
          </div>
        ))}
      </section>

      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="ketik di sini"
          style={styles.input}
        />
        <button type="submit" disabled={isLoading} style={styles.button}>
          {isLoading ? "…" : "kirim"}
        </button>
      </form>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  // FULL WIDTH DARK
  main: {
    minHeight: "100vh",
    background: "#0B0F14",
    color: "#E6EAF2",
    fontFamily: "Inter, system-ui, Segoe UI, Roboto, Arial, sans-serif",
    padding: "16px"
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8
  },
  title: { margin: 0, fontSize: 24, fontWeight: 700 },
  chatBox: {
    width: "100%",
    height: "65vh",
    background: "#0F1520",
    border: "1px solid #1B2332",
    borderRadius: 12,
    padding: 12,
    overflowY: "auto",
    boxShadow: "inset 0 0 0 1px rgba(27,35,50,0.25)"
  },
  userMsg: { marginBottom: 12, textAlign: "right" },
  assistantMsg: { marginBottom: 12, textAlign: "left" },
  role: { fontSize: 10, color: "#90A4BF", letterSpacing: 0.5, marginBottom: 4 },
  bubble: {
    display: "inline-block",
    maxWidth: "100%",
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid transparent",
    whiteSpace: "pre-wrap",
    textAlign: "left"
  },
  userBubble: { background: "#11223A", borderColor: "#1E3457" },
  assistantBubble: { background: "#0D1A2B", borderColor: "#1B2A45" },
  toolResult: {
    marginTop: 6,
    fontSize: 12,
    background: "#0B1322",
    color: "#D8E2FF",
    padding: 10,
    borderRadius: 8,
    border: "1px solid #1C2A44",
    overflowX: "auto"
  },
  form: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: 8,
    marginTop: 12
  },
  input: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid #203049",
    background: "#0B1320",
    color: "#E6EAF2",
    outline: "none"
  },
  button: {
    padding: "12px 18px",
    borderRadius: 12,
    border: "1px solid #2A3D64",
    background: "#1E3A8A",
    color: "#EAF2FF",
    fontWeight: 600,
    cursor: "pointer"
  }
};
