import { useEffect, useRef, useState } from "react";
import "./App.css";

export default function App() {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask me anything about the Walmart 2026 Annual Report. I will synthesize information across all relevant pages and attach the combined source text.",
      combinedSource: "",
      pages: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore if clipboard access is blocked
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    const userMsg = { id: Date.now().toString(), role: "user", text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          text: data.answer,
          combinedSource: data.combined_source || "",
          pages: data.pages || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          text: `Error: ${err.message || "Could not reach FastAPI backend."}`,
          combinedSource: "",
          pages: [],
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        text: "Conversation reset. Ask a new question about the Walmart 2026 Annual Report.",
        combinedSource: "",
        pages: [],
      },
    ]);
  };

  return (
    <div className="chat-shell">
      <header className="chat-header">
        <div className="brand">
          <div className="status-dot" title="Connected to FastAPI" />
          <div>
            <h1>Financial RAG Analyst</h1>
            <span>Walmart 2026 Annual Report • Full Document</span>
          </div>
        </div>
        <button className="outline-btn" onClick={clearChat} type="button">
          New Chat
        </button>
      </header>

      <main className="chat-stream">
        {messages.map((msg) => (
          <div key={msg.id} className={`msg-row ${msg.role}`}>
            <div className={`msg-card ${msg.role} ${msg.isError ? "error-card" : ""}`}>
              <div className="msg-meta">
                <span>{msg.role === "user" ? "You" : "Analyst"}</span>
                {msg.role === "assistant" && !msg.isError && (
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => handleCopy(msg.id, msg.text)}
                  >
                    {copiedId === msg.id ? "Copied" : "Copy"}
                  </button>
                )}
              </div>

              <p className="msg-body">{msg.text}</p>

              {msg.combinedSource && (
                <div className="evidence-section">
                  <details className="evidence-item">
                    <summary>
                      <span className="page-pill">
                        Pages {msg.pages.join(", ")}
                      </span>
                      <span className="summary-hint">
                        View combined page information
                      </span>
                    </summary>
                    <p className="evidence-text">{msg.combinedSource}</p>
                  </details>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg-row assistant">
            <div className="msg-card assistant loading-card">
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
              <span className="loading-label">Searching all pages...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      <form className="input-dock" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Ask a question across the full annual report..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="send-btn" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}