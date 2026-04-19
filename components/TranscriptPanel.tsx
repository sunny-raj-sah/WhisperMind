"use client";
import { useEffect, useRef } from "react";
import { TranscriptChunk } from "@/lib/types";
import styles from "./TranscriptPanel.module.css";

interface Props {
  chunks: TranscriptChunk[];
  isRecording: boolean;
  micError: string | null;
  onStart: () => void;
  onStop: () => void;
  apiKey: string;
}

export default function TranscriptPanel({ chunks, isRecording, micError, onStart, onStop, apiKey }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chunks]);

  const canRecord = !!apiKey;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Transcript</span>
        {isRecording && (
          <span className={styles.liveIndicator}>
            <span className={styles.dot} />
            LIVE
          </span>
        )}
      </div>

      <div className={styles.scrollArea}>
        {chunks.length === 0 ? (
          <div className={styles.empty}>
            {isRecording
              ? "Listening… speak to see transcript"
              : "Start recording to see your transcript here"}
          </div>
        ) : (
          chunks.map((chunk) => (
            <div key={chunk.id} className={`${styles.chunk} fade-in-up`}>
              <span className={styles.time}>{formatTime(chunk.timestamp)}</span>
              <p className={styles.text}>{chunk.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className={styles.controls}>
        {micError && <p className={styles.error}>{micError}</p>}
        {!canRecord && !isRecording && (
          <p className={styles.hint}>Add your Groq API key in Settings to start</p>
        )}
        <button
          className={`${styles.micBtn} ${isRecording ? styles.micBtnActive : ""}`}
          onClick={isRecording ? onStop : onStart}
          disabled={!canRecord}
        >
          {isRecording ? (
            <>
              <span className={styles.stopIcon} />
              Stop Recording
            </>
          ) : (
            <>
              <MicIcon />
              Start Recording
            </>
          )}
          {isRecording && <span className={styles.pulseRing} />}
        </button>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
      <path d="M19 10v2a7 7 0 01-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  );
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
