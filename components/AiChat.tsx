"use client";
import { useState, useRef, useEffect } from "react";
import { ScoredOpportunity, StudentProfile } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Which opportunity should I apply to first?",
  "How can I improve my profile for the top opportunity?",
  "What documents should I prepare this week?",
  "Am I eligible for the scholarship?",
  "Write me a quick intro for my application",
];

interface Props {
  opportunities: ScoredOpportunity[];
  profile: StudentProfile;
}

export default function AiChat({ opportunities, profile }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hi ${profile.name || "there"}! 👋 I've analyzed all your opportunities and your profile. Ask me anything — which to apply to first, how to strengthen your application, what documents to prepare, or anything else!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text?: string) {
    const userText = (text ?? input).trim();
    if (!userText || loading) return;

    const userMsg: Message = { role: "user", content: userText };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          opportunities,
          profile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, something went wrong. Try again." },
      ]);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-chat">
      <div className="chat-header">
        <div className="chat-header-left">
          <span className="chat-icon">🤖</span>
          <div>
            <div className="chat-title">AI Advisor</div>
            <div className="chat-sub">Knows all your {opportunities.length} opportunities</div>
          </div>
        </div>
        <span className="premium-tag">✨ Premium</span>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-bubble ${msg.role}`}>
            {msg.role === "assistant" && <span className="bubble-icon">🤖</span>}
            <div className="bubble-text">{msg.content}</div>
            {msg.role === "user" && <span className="bubble-icon">👤</span>}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant">
            <span className="bubble-icon">🤖</span>
            <div className="bubble-typing">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length === 1 && (
        <div className="chat-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion-chip" onClick={() => sendMessage(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="chat-input-row">
        <input
          className="chat-input"
          placeholder="Ask about your opportunities…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
          disabled={loading}
        />
        <button
          className="chat-send"
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
        >
          Send
        </button>
      </div>
    </div>
  );
}
