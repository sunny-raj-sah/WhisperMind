"use client";
import { SuggestionBatch, Suggestion, SuggestionType } from "@/lib/types";
import styles from "./SuggestionsPanel.module.css";

interface Props {
  batches: SuggestionBatch[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSuggestionClick: (s: Suggestion) => void;
  isRecording: boolean;
}

const TYPE_LABELS: Record<SuggestionType, string> = {
  question: "Question to Ask",
  talking_point: "Talking Point",
  fact_check: "Fact Check",
  clarification: "Clarification",
  answer: "Direct Answer",
};

const TYPE_COLORS: Record<SuggestionType, string> = {
  question: "#6c6cff",
  talking_point: "#22d3a0",
  fact_check: "#fbbf24",
  clarification: "#a78bfa",
  answer: "#60a5fa",
};

export default function SuggestionsPanel({ batches, isLoading, error, onRefresh, onSuggestionClick, isRecording }: Props) {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Live Suggestions</span>
        <button
          className={styles.refreshBtn}
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh suggestions"
        >
          <span className={`${styles.refreshIcon} ${isLoading ? styles.spinning : ""}`}>
            <RefreshIcon />
          </span>
          {isLoading ? "Thinking…" : "Refresh"}
        </button>
      </div>

      <div className={styles.scrollArea}>
        {error && <div className={styles.error}>{error}</div>}

        {isLoading && batches.length === 0 && (
          <div className={styles.skeleton}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!isLoading && batches.length === 0 && !error && (
          <div className={styles.empty}>
            {isRecording
              ? "Generating suggestions as you speak…"
              : "Start recording, then click Refresh to get AI suggestions"}
          </div>
        )}

        {batches.map((batch, batchIdx) => (
          <div key={batch.id} className={styles.batch}>
            <div className={styles.batchMeta}>
              <span className={styles.batchTime}>{formatTime(batch.timestamp)}</span>
              {batchIdx === 0 && <span className={styles.newBadge}>New</span>}
            </div>
            {batch.suggestions.map((s, i) => (
              <SuggestionCard
                key={s.id}
                suggestion={s}
                index={i}
                onClick={onSuggestionClick}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SuggestionCard({ suggestion, index, onClick }: { suggestion: Suggestion; index: number; onClick: (s: Suggestion) => void }) {
  const color = TYPE_COLORS[suggestion.type] || "#6c6cff";

  return (
    <button
      className={`${styles.card} fade-in-up`}
      style={{ animationDelay: `${index * 60}ms`, "--accent-color": color } as React.CSSProperties}
      onClick={() => onClick(suggestion)}
    >
      <div className={styles.cardTop}>
        <span className={styles.typeTag} style={{ color, borderColor: `${color}40`, background: `${color}15` }}>
          {TYPE_LABELS[suggestion.type]}
        </span>
      </div>
      <div className={styles.cardTitle}>{suggestion.title}</div>
      <div className={styles.cardPreview}>{suggestion.preview}</div>
      <div className={styles.cardCta}>Click for detailed answer →</div>
    </button>
  );
}

function SkeletonCard() {
  return (
    <div className={styles.skeletonCard}>
      <div className={styles.skeletonTag} />
      <div className={styles.skeletonLine} style={{ width: "60%" }} />
      <div className={styles.skeletonLine} style={{ width: "90%" }} />
      <div className={styles.skeletonLine} style={{ width: "75%" }} />
    </div>
  );
}

function RefreshIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M23 4v6h-6"/>
      <path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
    </svg>
  );
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
