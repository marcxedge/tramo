import { useMemo, useRef, useState } from "react";
import { parseAnalyzer } from "../domain/analyzer";
import type { Reading, SessionResult, StartTime } from "../domain/types";
import { processSession } from "../domain/windows";
import { readStartTimes } from "../domain/workbook";

export interface LoadedFile<T> {
  name: string;
  size: number;
  data?: T;
  error?: string;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const DEFAULT_WINDOW_SECONDS = 120;

/** Holds the two uploaded files and the window length, and derives the result. */
export function useMeasurementSession() {
  const [analyzer, setAnalyzer] = useState<LoadedFile<Reading[]> | null>(null);
  const [times, setTimes] = useState<LoadedFile<StartTime[]> | null>(null);
  const [windowSeconds, setWindowSeconds] = useState(DEFAULT_WINDOW_SECONDS);
  // Bumped on reset so a file still being read cannot repopulate a cleared session.
  const generation = useRef(0);

  async function load<T>(file: File, set: (f: LoadedFile<T>) => void, read: (f: File) => Promise<T>) {
    const run = generation.current;
    const base = { name: file.name, size: file.size };
    set(base);
    let next: LoadedFile<T>;
    try {
      next = { ...base, data: await read(file) };
    } catch (e) {
      next = { ...base, error: message(e) };
    }
    if (run === generation.current) set(next);
  }

  const loadAnalyzer = (file: File) => load(file, setAnalyzer, async (f) => parseAnalyzer(await f.text()));
  const loadTimes = (file: File) =>
    load(file, setTimes, async (f) => readStartTimes(f.name, await f.arrayBuffer()));

  /** Discard both files and the result, and restore the default duration. */
  function reset() {
    generation.current += 1;
    setAnalyzer(null);
    setTimes(null);
    setWindowSeconds(DEFAULT_WINDOW_SECONDS);
  }

  const result: SessionResult | null = useMemo(() => {
    if (!analyzer?.data || !times?.data || !(windowSeconds >= 1)) return null;
    return processSession(analyzer.data, times.data, windowSeconds);
  }, [analyzer, times, windowSeconds]);

  const hasInput = analyzer !== null || times !== null || windowSeconds !== DEFAULT_WINDOW_SECONDS;
  return { analyzer, times, windowSeconds, setWindowSeconds, loadAnalyzer, loadTimes, result, reset, hasInput };
}
