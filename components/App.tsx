"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { DEFAULT_SETTINGS, Settings, SuggestionBatch, ChatMessage, TranscriptChunk, Suggestion } from "@/lib/types";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import TranscriptPanel from "./TranscriptPanel";
import SuggestionsPanel from "./SuggestionsPanel";
import ChatPanel from "./ChatPanel";
import SettingsModal from "./SettingsModal";
import styles from "./App.module.css";

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [transcript, setTranscript] = useState<TranscriptChunk[]>([]);
  const [batches, setBatches] = useState<SuggestionBatch[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);

  const transcriptRef = useRef<TranscriptChunk[]>([]);
  transcriptRef.current = transcript;

  // ── Transcription ─────────────────────────────────────────────────────────
  const handleChunk = useCallback(async (blob: Blob) => {
    if (!apiKey) return;
    try {
      const form = new FormData();
      form.append("file", blob, "audio.webm");
      form.append("apiKey", apiKey);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (data.text?.trim()) {
        const chunk: TranscriptChunk = {
          id: crypto.randomUUID(),
          text: data.text.trim(),
          timestamp: Date.now(),
        };
        setTranscript((prev) => [...prev, chunk]);
      }
    } catch (e) {
      console.error("Transcription error:", e);
    }
  }, [apiKey]);

  const { isRecording, error: micError, start, stop, forceFlush } = useAudioRecorder({
    onChunkReady: handleChunk,
    intervalMs: settings.refreshInterval,
  });

  // ── Suggestions ───────────────────────────────────────────────────────────
  const fetchSuggestions = useCallback(async (txLines: TranscriptChunk[]) => {
    if (!apiKey) return;
    setIsLoadingSuggestions(true);
    setSuggestionsError(null);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: txLines.map((c) => c.text),
          prompt: settings.suggestionPrompt,
          apiKey,
          contextWindow: settings.suggestionContextLines,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const raw = await res.text();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Invalid response");

      const suggestions: Suggestion[] = parsed.slice(0, 3).map((s: Partial<Suggestion>) => ({
        id: crypto.randomUUID(),
        type: s.type || "question",
        title: s.title || "Suggestion",
        preview: s.preview || "",
        timestamp: Date.now(),
      }));

      const batch: SuggestionBatch = {
        id: crypto.randomUUID(),
        suggestions,
        timestamp: Date.now(),
      };
      setBatches((prev) => [batch, ...prev]);
    } catch (e: unknown) {
      setSuggestionsError(e instanceof Error ? e.message : "Failed to load suggestions");
    } finally {
      setIsLoadingSuggestions(false);
    }
  }, [apiKey, settings]);

  // Auto-refresh suggestions every interval while recording
  useEffect(() => {
    if (!isRecording) return;
    const id = setInterval(() => {
      fetchSuggestions(transcriptRef.current);
    }, settings.refreshInterval);
    return () => clearInterval(id);
  }, [isRecording, fetchSuggestions, settings.refreshInterval]);

  const handleManualRefresh = useCallback(() => {
    if (isRecording) forceFlush();
    fetchSuggestions(transcriptRef.current);
  }, [isRecording, forceFlush, fetchSuggestions]);

  // ── Chat ──────────────────────────────────────────────────────────────────
  const sendChatMessage = useCallback(async (content: string) => {
    if (!apiKey || !content.trim()) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: Date.now(),
    };
    setChatHistory((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    const assistantId = crypto.randomUUID();
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
    };
    setChatHistory((prev) => [...prev, assistantMsg]);

    try {
      const messages = [...chatHistory, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          transcript: transcriptRef.current.map((c) => c.text),
          chatPrompt: settings.chatPrompt,
          apiKey,
          contextWindow: settings.chatContextLines,
        }),
      });

      if (!res.ok) throw new Error(await res.text());

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") break;
          try {
            const chunk = JSON.parse(raw);
            const delta = chunk.choices?.[0]?.delta?.content;
            if (delta) {
              setChatHistory((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + delta } : m
                )
              );
            }
          } catch {}
        }
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Chat failed";
      setChatHistory((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: `Error: ${msg}` } : m
        )
      );
    } finally {
      setIsChatLoading(false);
    }
  }, [apiKey, chatHistory, settings]);

  const handleSuggestionClick = useCallback((suggestion: Suggestion) => {
    const prompt = `[${suggestion.type.replace("_", " ").toUpperCase()}] ${suggestion.title}\n\n${suggestion.preview}`;
    sendChatMessage(prompt);
  }, [sendChatMessage]);

  // ── Export ────────────────────────────────────────────────────────────────
  const handleExport = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      transcript: transcript.map((c) => ({
        timestamp: new Date(c.timestamp).toISOString(),
        text: c.text,
      })),
      suggestionBatches: batches.map((b) => ({
        timestamp: new Date(b.timestamp).toISOString(),
        suggestions: b.suggestions.map((s) => ({
          type: s.type,
          title: s.title,
          preview: s.preview,
        })),
      })),
      chatHistory: chatHistory.map((m) => ({
        timestamp: new Date(m.timestamp).toISOString(),
        role: m.role,
        content: m.content,
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `WhisperMind-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const needsApiKey = !apiKey;

  return (
    <div className={styles.root}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoMark} />
          <span>WhisperMind </span>
          <span className={styles.logoBadge}>Copilot</span>
        </div>
        <div className={styles.headerRight}>
          {needsApiKey && (
            <span className={styles.apiKeyHint}>↗ Add your Groq API key in Settings</span>
          )}
          <button className={styles.btnGhost} onClick={handleExport} title="Export session">
            <ExportIcon />
            Export
          </button>
          <button className={styles.btnGhost} onClick={() => setShowSettings(true)} title="Settings">
            <SettingsIcon />
            Settings
          </button>
        </div>
      </header>

      {/* 3-column layout */}
      <main className={styles.columns}>
        <TranscriptPanel
          chunks={transcript}
          isRecording={isRecording}
          micError={micError}
          onStart={start}
          onStop={stop}
          apiKey={apiKey}
        />
        <SuggestionsPanel
          batches={batches}
          isLoading={isLoadingSuggestions}
          error={suggestionsError}
          onRefresh={handleManualRefresh}
          onSuggestionClick={handleSuggestionClick}
          isRecording={isRecording}
        />
        <ChatPanel
          messages={chatHistory}
          isLoading={isChatLoading}
          onSend={sendChatMessage}
          apiKey={apiKey}
        />
      </main>

      {showSettings && (
        <SettingsModal
          apiKey={apiKey}
          settings={settings}
          onApiKeyChange={setApiKey}
          onSettingsChange={setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

function ExportIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
      <polyline points="7,10 12,15 17,10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  );
}
