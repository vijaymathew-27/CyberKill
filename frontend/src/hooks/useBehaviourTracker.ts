import { useCallback, useEffect, useRef, useState } from "react";
import type { BehaviourSignals } from "../types/payment";

const PAUSE_THRESHOLD_MS = 1800;

function logDerivedEventToIndexedDB(sessionId: string, eventType: string) {
  if (typeof indexedDB === "undefined") return;
  try {
    const req = indexedDB.open("cyberkill_demo_behaviour", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("events")) {
        db.createObjectStore("events", { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("events", "readwrite");
      tx.objectStore("events").add({
        sessionId,
        eventType,
        timestamp: Date.now(),
      });
    };
  } catch {
    // Ignore IndexedDB errors in restricted environments
  }
}

export function useBehaviourTracker(sessionId: string) {
  const sessionStartRef = useRef<number>(Date.now());
  const amountStartRef = useRef<number | null>(null);
  const lastKeyTimeRef = useRef<number | null>(null);
  const intervalsRef = useRef<number[]>([]);

  const [signals, setSignals] = useState<BehaviourSignals>({
    session_duration_ms: 0,
    amount_entry_ms: 0,
    mean_typing_interval_ms: 0,
    backspace_count: 0,
    paste_count: 0,
    pause_count: 0,
    field_corrections: 0,
    navigation_back_count: 0,
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSignals((prev) => ({
        ...prev,
        session_duration_ms: Date.now() - sessionStartRef.current,
      }));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const recordKeyTiming = useCallback(
    (key: string) => {
      const now = Date.now();
      if (amountStartRef.current === null) {
        amountStartRef.current = now;
      }
      if (lastKeyTimeRef.current !== null) {
        const delta = now - lastKeyTimeRef.current;
        if (delta > PAUSE_THRESHOLD_MS) {
          setSignals((prev) => ({ ...prev, pause_count: prev.pause_count + 1 }));
          logDerivedEventToIndexedDB(sessionId, "pause");
        } else {
          intervalsRef.current.push(delta);
        }
      }
      lastKeyTimeRef.current = now;

      const mean =
        intervalsRef.current.length > 0
          ? intervalsRef.current.reduce((a, b) => a + b, 0) / intervalsRef.current.length
          : 0;

      const isBackspace = key === "Backspace";
      setSignals((prev) => ({
        ...prev,
        amount_entry_ms: amountStartRef.current ? now - amountStartRef.current : 0,
        mean_typing_interval_ms: Math.round(mean),
        backspace_count: prev.backspace_count + (isBackspace ? 1 : 0),
        field_corrections: prev.field_corrections + (isBackspace ? 1 : 0),
      }));
    },
    [sessionId]
  );

  const recordPaste = useCallback(() => {
    logDerivedEventToIndexedDB(sessionId, "paste");
    setSignals((prev) => ({ ...prev, paste_count: prev.paste_count + 1 }));
  }, [sessionId]);

  const recordNavigationBack = useCallback(() => {
    logDerivedEventToIndexedDB(sessionId, "nav_back");
    setSignals((prev) => ({
      ...prev,
      navigation_back_count: prev.navigation_back_count + 1,
    }));
  }, [sessionId]);

  const reset = useCallback(() => {
    sessionStartRef.current = Date.now();
    amountStartRef.current = null;
    lastKeyTimeRef.current = null;
    intervalsRef.current = [];
    setSignals({
      session_duration_ms: 0,
      amount_entry_ms: 0,
      mean_typing_interval_ms: 0,
      backspace_count: 0,
      paste_count: 0,
      pause_count: 0,
      field_corrections: 0,
      navigation_back_count: 0,
    });
  }, []);

  return {
    signals,
    recordKeyTiming,
    recordPaste,
    recordNavigationBack,
    reset,
  };
}
