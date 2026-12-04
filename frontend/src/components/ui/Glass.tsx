import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

export function GlassCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-card rounded-xl", className)} {...props} />;
}

export function GlassPanel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-panel rounded-xl", className)} {...props} />;
}

export function GlassStatCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-stat p-4", className)} {...props} />;
}

export function GlassSidebar({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <aside className={cn("glass-sidebar", className)} {...props} />;
}

export function GlassNavigation({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <header className={cn("glass-nav", className)} {...props} />;
}

export function GlassModal({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cn("glass-modal", className)} {...props}>
      {children}
    </div>
  );
}

export function GlassDropdown({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-dropdown overflow-hidden rounded-xl", className)} {...props} />;
}

export function GlassTooltip({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute z-50 w-max max-w-[240px] rounded-md px-2.5 py-1.5 text-[11px] leading-snug font-medium text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function GlassButton({ className, ...props }: HTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn("glass-button rounded-lg", className)} {...props} />;
}
