import { useRef, type ReactNode } from "react";
import { Icon } from "./Icons";

/**
 * ریل افقی با اسکرول نرم و دکمه‌های کنترل.
 * در RTL، مقدار scrollLeft منفی است، پس جهت اسکرول معکوس می‌شود.
 */
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);

  const step = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const amount = Math.max(el.clientWidth * 0.82, 260);
    el.scrollBy({ left: (rtl ? -dir : dir) * amount, behavior: "smooth" });
  };

  return (
    <div className="rail" role="group" aria-label={label}>
      <button
        type="button"
        className="rail-nav rail-next"
        aria-label={`${label} - بعدی`}
        onClick={() => step(1)}
      >
        <Icon name="chevron" size={18} />
      </button>

      <div className="rail-track" ref={trackRef} tabIndex={0}>
        {children}
      </div>

      <button
        type="button"
        className="rail-nav rail-prev"
        aria-label={`${label} - قبلی`}
        onClick={() => step(-1)}
      >
        <Icon name="chevronLeft" size={18} />
      </button>
    </div>
  );
}
