"use client";
import { useEffect, useRef, useState, KeyboardEvent } from "react";
import { ChatMessage } from "@/lib/types";
import styles from "./ChatPanel.module.css";

interface Props {
  messages: ChatMessage[];
  isLoading: boolean;
  onSend: (content: string) => void;
  apiKey: string;
}

export default function ChatPanel({ messages, isLoading, onSend, apiKey }: Props) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const val = input.trim();
    if (!val || isLoading) return;
    setInput("");
    onSend(val);
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const canSend = !!apiKey && !isLoading && input.trim().length > 0;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Chat</span>
        {isLoading && (
          <span className={styles.typing}>
            <span className={styles.typingDot} />
            <span className={styles.typingDot} />
            <span className={styles.typingDot} />
          </span>
        )}
      </div>

      <div className={styles.scrollArea}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>💬</div>
            <p>Click a suggestion card or type a question below</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.message} ${msg.role === "user" ? styles.user : styles.assistant} fade-in-up`}
          >
            <div className={styles.bubble}>
              <MarkdownText text={msg.content} />
            </div>
            <span className={styles.time}>{formatTime(msg.timestamp)}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className={styles.inputArea}>
        {!apiKey && (
          <p className={styles.apiHint}>Add your Groq API key in Settings to use chat</p>
        )}
        <div className={styles.inputRow}>
          <textarea
            ref={textareaRef}
            className={styles.textarea}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything about the meeting…"
            rows={2}
            disabled={!apiKey}
          />
          <button
            className={`${styles.sendBtn} ${canSend ? styles.sendBtnActive : ""}`}
            onClick={handleSend}
            disabled={!canSend}
          >
            <SendIcon />
          </button>
        </div>
        <p className={styles.hint}>Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  );
}

// Minimal markdown: bold, code, bullet lists, line breaks
function MarkdownText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className={styles.markdownBody}>
      {lines.map((line, i) => {
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return <li key={i} className={styles.li}>{renderInline(line.slice(2))}</li>;
        }
        if (line.startsWith("**") && line.endsWith("**")) {
          return <strong key={i} className={styles.heading}>{line.slice(2, -2)}</strong>;
        }
        if (line === "") return <br key={i} />;
        return <p key={i} className={styles.p}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i} className={styles.code}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22,2 15,22 11,13 2,9"/>
    </svg>
  );
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
