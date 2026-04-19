"use client";
import { useState } from "react";
import { Settings, DEFAULT_SETTINGS } from "@/lib/types";
import styles from "./SettingsModal.module.css";

interface Props {
  apiKey: string;
  settings: Settings;
  onApiKeyChange: (key: string) => void;
  onSettingsChange: (s: Settings) => void;
  onClose: () => void;
}

export default function SettingsModal({ apiKey, settings, onApiKeyChange, onSettingsChange, onClose }: Props) {
  const [localKey, setLocalKey] = useState(apiKey);
  const [localSettings, setLocalSettings] = useState<Settings>(settings);
  const [showKey, setShowKey] = useState(false);

  const update = (field: keyof Settings, value: string | number) => {
    setLocalSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onApiKeyChange(localKey.trim());
    onSettingsChange(localSettings);
    onClose();
  };

  const handleReset = () => {
    setLocalSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Settings</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          {/* API Key */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Groq API Key</h3>
            <p className={styles.sectionDesc}>
              Get your key at{" "}
              <a href="https://console.groq.com" target="_blank" rel="noopener" className={styles.link}>
                console.groq.com
              </a>
              . Never stored on any server.
            </p>
            <div className={styles.keyRow}>
              <input
                type={showKey ? "text" : "password"}
                className={styles.input}
                value={localKey}
                onChange={(e) => setLocalKey(e.target.value)}
                placeholder="gsk_..."
                spellCheck={false}
              />
              <button className={styles.eyeBtn} onClick={() => setShowKey(!showKey)}>
                {showKey ? "Hide" : "Show"}
              </button>
            </div>
          </section>

          {/* Models info */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Models</h3>
            <div className={styles.modelRow}>
              <span className={styles.modelLabel}>Transcription</span>
              <span className={styles.modelValue}>whisper-large-v3</span>
            </div>
            <div className={styles.modelRow}>
              <span className={styles.modelLabel}>Suggestions &amp; Chat</span>
              <span className={styles.modelValue}>moonshotai/kimi-k2-instruct</span>
            </div>
          </section>

          {/* Refresh interval */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Refresh Interval</h3>
            <div className={styles.row}>
              <label className={styles.label}>Auto-refresh every (seconds)</label>
              <input
                type="number"
                className={`${styles.input} ${styles.narrow}`}
                min={10}
                max={120}
                value={localSettings.refreshInterval / 1000}
                onChange={(e) => update("refreshInterval", Number(e.target.value) * 1000)}
              />
            </div>
          </section>

          {/* Context windows */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Context Windows</h3>
            <div className={styles.row}>
              <label className={styles.label}>Suggestions — transcript lines to use</label>
              <input
                type="number"
                className={`${styles.input} ${styles.narrow}`}
                min={5}
                max={200}
                value={localSettings.suggestionContextLines}
                onChange={(e) => update("suggestionContextLines", Number(e.target.value))}
              />
            </div>
            <div className={styles.row}>
              <label className={styles.label}>Chat — transcript lines to use</label>
              <input
                type="number"
                className={`${styles.input} ${styles.narrow}`}
                min={5}
                max={200}
                value={localSettings.chatContextLines}
                onChange={(e) => update("chatContextLines", Number(e.target.value))}
              />
            </div>
          </section>

          {/* Suggestion prompt */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Live Suggestion Prompt</h3>
            <p className={styles.sectionDesc}>Appended to the system prompt when generating suggestions.</p>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              value={localSettings.suggestionPrompt}
              onChange={(e) => update("suggestionPrompt", e.target.value)}
              rows={4}
            />
          </section>

          {/* Chat prompt */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Chat System Prompt</h3>
            <p className={styles.sectionDesc}>Defines the assistant persona for detailed answers.</p>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              value={localSettings.chatPrompt}
              onChange={(e) => update("chatPrompt", e.target.value)}
              rows={3}
            />
          </section>
        </div>

        <div className={styles.footer}>
          <button className={styles.resetBtn} onClick={handleReset}>Reset to Defaults</button>
          <div className={styles.footerRight}>
            <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button className={styles.saveBtn} onClick={handleSave}>Save Settings</button>
          </div>
        </div>
      </div>
    </div>
  );
}
