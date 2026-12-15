import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Toasts draw themselves (see dsToast); this only positions them. */
const Toaster = (props: ToasterProps) => (
  <Sonner
    className="toaster"
    style={{ "--width": "480px", fontFamily: "inherit" } as CSSProperties}
    {...props}
  />
);

export { Toaster };
