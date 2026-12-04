import { FlaskConical } from "lucide-react";
import { cn } from "../../lib/utils";
import { DEMO_NOTICE } from "../../data/demo";

export function DemoNotice({
  text = DEMO_NOTICE,
  compact = false,
  className,
}: {
  text?: string;
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-warn/25 bg-warn/10 px-2 py-0.5 text-[9.5px] font-semibold tracking-wide text-warn uppercase",
          className,
        )}
        title={text}
      >
        <FlaskConical className="h-2.5 w-2.5" /> Demo data
      </span>
    );
  }
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-warn/20 bg-warn/[0.06] px-3 py-2.5",
        className,
      )}
      role="note"
    >
      <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" aria-hidden />
      <p className="text-[11px] leading-relaxed text-warn/90">{text}</p>
    </div>
  );
}
