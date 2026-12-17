import { dsToast } from "@/components/ui/ds-toast";

/** What the bar's Reshuffle button calls on the suggestions below it. */
export interface Reshuffler {
  reshuffle: () => void;
}

/** Shown after every reshuffle. same: the AI picked the same people again. */
export const toastReshuffled = (places: number, same: boolean) =>
  same
    ? dsToast("info", "No better match found. Suggestions stay the same.")
    : dsToast(
        "success",
        `Suggestions reshuffled · ${places} open ${places === 1 ? "place" : "places"} refilled`,
      );
