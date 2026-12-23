import { useEffect, useRef, useState, type ComponentProps } from "react";
import { ApplicantTable } from "./ApplicantTable";

/** How many rows the list adds each time it is scrolled to the end. */
const STEP = 20;

/**
 * The open role's list in AI mode: it scrolls inside its own box (the role header stays above it)
 * and draws 20 more rows each time it reaches the end, so a batch of 50 stays fast.
 */
export function BatchTable(props: ComponentProps<typeof ApplicantTable>) {
  const [count, setCount] = useState(STEP);
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const more = props.people.length > count;
  useEffect(() => {
    if (!more || !end.current) return;
    const seen = new IntersectionObserver(
      (items) => {
        if (items.some((i) => i.isIntersecting)) setCount((n) => n + STEP);
      },
      { root: box.current, rootMargin: "120px" },
    );
    seen.observe(end.current);
    return () => seen.disconnect();
  }, [more, count]);
  if (props.people.length === 0) return null;
  return (
    <div ref={box} className="max-h-[520px] overflow-y-auto">
      <ApplicantTable {...props} people={props.people.slice(0, count)} stickyHead />
      {more && (
        <div ref={end} className="py-3 text-center text-xs text-neutral-muted">
          Loading more…
        </div>
      )}
    </div>
  );
}
