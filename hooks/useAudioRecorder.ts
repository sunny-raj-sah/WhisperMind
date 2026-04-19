"use client";
import { useRef, useState, useCallback } from "react";

interface UseAudioRecorderProps {
  onChunkReady: (blob: Blob) => void;
  intervalMs?: number;
}

export function useAudioRecorder({ onChunkReady, intervalMs = 30000 }: UseAudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const flushChunk = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  }, []);

  const startNewSegment = useCallback((stream: MediaStream) => {
    chunksRef.current = [];

    // Pick best supported mime type
    const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find(
      (m) => MediaRecorder.isTypeSupported(m)
    ) || "";

    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      if (chunksRef.current.length > 0) {
        const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
        if (blob.size > 1000) onChunkReady(blob); // skip near-empty chunks
      }
      // If still recording, restart a new segment
      if (streamRef.current) startNewSegment(streamRef.current);
    };

    recorder.start();
    recorderRef.current = recorder;
  }, [onChunkReady]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      setIsRecording(true);
      startNewSegment(stream);

      intervalRef.current = setInterval(() => {
        flushChunk();
      }, intervalMs);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Mic access denied";
      setError(msg);
    }
  }, [startNewSegment, flushChunk, intervalMs]);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      // Override onstop to not restart
      recorderRef.current.onstop = () => {
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          if (blob.size > 1000) onChunkReady(blob);
        }
      };
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  }, [onChunkReady]);

  const forceFlush = useCallback(() => {
    flushChunk();
  }, [flushChunk]);

  return { isRecording, error, start, stop, forceFlush };
}
