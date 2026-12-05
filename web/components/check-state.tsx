"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { runTimes } from "@/lib/mock/workspace";

export type CheckStatus = "idle" | "running" | "leaks" | "clean";

type CheckState = {
  status: CheckStatus;
  runCheck: () => Promise<void>;
  applyFixes: () => Promise<void>;
};

const Ctx = createContext<CheckState | null>(null);
const longestRun = Math.max(...Object.values(runTimes)) * 1000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Prototype: simulated solver runs; swap for API calls (POST /workspaces/{id}/verify, /fix) when the backend exists.
export function CheckProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<CheckStatus>("leaks");

  const runCheck = useCallback(async () => {
    setStatus("running");
    await wait(longestRun + 300);
    setStatus("leaks");
  }, []);

  const applyFixes = useCallback(async () => {
    setStatus("running");
    await wait(1600);
    setStatus("clean");
  }, []);

  return <Ctx.Provider value={{ status, runCheck, applyFixes }}>{children}</Ctx.Provider>;
}

export function useCheck() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCheck must be used inside <CheckProvider>");
  return ctx;
}
