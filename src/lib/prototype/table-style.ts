import { cn } from "@/lib/utils";

/** The Figma table look shared by Pending, Joined, Rejected, Removed and the zone lists. */
export const TABLE_CARD = "overflow-x-auto rounded-xl border border-[#EAECF0] bg-white";
export const TABLE_HEAD = "bg-[#F5F3FF] text-xs text-[#667085]";
export const HEAD_BG = "bg-[#F5F3FF]";
/** Rows alternate white and a very light lavender; a picked row is purple. */
export const rowTone = (picked: boolean) =>
  cn(
    "text-sm text-[#121212]",
    picked ? "bg-primary-subtle" : "even:bg-[#FAF9FF] hover:bg-[#F5F3FF]",
  );

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
/** Mock check-in for the event day: only crew with a zone can check in, about one in ten has. */
export const isCheckedIn = (id: string, hasZone: boolean) => hasZone && hash(id) % 10 === 0;
