import { useEffect, useState } from "react";

export type AiView = "list" | "board";
const KEY = "crew-ai-view";

/** List or Board, remembered in this browser. Starts as List, also when storage is blocked. */
export function useAiView() {
  const [view, setView] = useState<AiView>("list");
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "board") setView("board");
    } catch {
      // Private mode: keep the default.
    }
  }, []);
  const choose = (v: AiView) => {
    setView(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {
      // Private mode: the choice lasts until the page is left.
    }
  };
  return [view, choose] as const;
}
