import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { GlassCard } from "./Glass";
import { Tooltip } from "./Tooltip";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <GlassCard className={className} {...props} />;
}

interface SectionCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  info?: string;
}

export function SectionCard({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  bodyClassName,
  info,
}: SectionCardProps) {
  return (
    <Card className={cn("flex flex-col overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          {icon && (
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-raised text-cyan">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-semibold text-ink">{title}</h3>
              {info && (
                <Tooltip label={info}>
                  <span className="grid h-4 w-4 cursor-help place-items-center rounded-full border border-line text-[9px] font-semibold text-faint">
                    i
                  </span>
                </Tooltip>
              )}
            </div>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={cn("flex-1 p-4 sm:p-5", bodyClassName)}>{children}</div>
    </Card>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  meta,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-line/70 pb-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[11px] font-semibold tracking-[0.18em] text-cyan uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
        {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
