/**
 * Basiscomponenten van het designsysteem. Klein, consistent, alleen tokens.
 */
import Link from "next/link";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...a: Parameters<typeof clsx>) => twMerge(clsx(...a));

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
const btnBase =
  "inline-flex items-center justify-center gap-1.5 rounded-md px-3 h-8 text-sm font-medium whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none transition-colors";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-surface-muted",
  ghost: "text-ink hover:bg-surface-muted",
  danger: "bg-surface text-danger border border-line-strong hover:bg-danger-soft",
};

export function Button({
  variant = "secondary",
  size,
  className,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" }) {
  return <button className={cn(btnBase, btnVariants[variant], size === "sm" && "h-7 px-2 text-xs", className)} {...p} />;
}

export function ButtonLink({
  variant = "secondary",
  className,
  ...p
}: React.ComponentProps<typeof Link> & { variant?: BtnVariant }) {
  return <Link className={cn(btnBase, btnVariants[variant], className)} {...p} />;
}

export const inputCls =
  "w-full h-8 rounded-sm border border-line-strong bg-surface px-2 text-sm placeholder:text-muted focus:border-brand focus:outline-none";
export const textareaCls =
  "w-full rounded-sm border border-line-strong bg-surface px-2 py-1.5 text-sm placeholder:text-muted focus:border-brand focus:outline-none";

export function Label({ children, htmlFor, hint }: { children: React.ReactNode; htmlFor?: string; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-muted">
      {children}
      {hint && <span className="ml-1 font-normal">· {hint}</span>}
    </label>
  );
}

type Tone = "neutral" | "info" | "warning" | "danger" | "success" | "brand" | "off";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-muted text-muted border-line",
  info: "bg-info-soft text-info border-transparent",
  warning: "bg-warning-soft text-warning border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  success: "bg-success-soft text-success border-transparent",
  brand: "bg-brand-soft text-brand border-transparent",
  off: "bg-surface-muted text-muted line-through border-line",
};
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-sm border px-1.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Avatar({ initials, title, size = 22 }: { initials: string; title?: string; size?: number }) {
  return (
    <span
      title={title}
      aria-label={title}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-semibold text-white"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

export function PageHeader({ title, actions, children }: { title: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="border-b border-line bg-surface px-4 pt-3 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Tabs({ items, active }: { items: { key: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <nav className="-mb-px flex gap-4 overflow-x-auto" aria-label="Tabbladen">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={cn(
            "flex h-9 items-center gap-1.5 border-b-2 text-sm whitespace-nowrap",
            t.key === active ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count != null && t.count > 0 && <span className="tabular rounded-sm bg-surface-muted px-1 text-xs text-muted">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Section({ id, title, actions, children, className }: { id?: string; title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-14 border-b border-line", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 md:px-6">
          {title && <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="px-4 pb-4 md:px-6">{children}</div>
    </section>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-line px-3 py-3 text-sm text-muted">
      <span>{children}</span>
      {action}
    </div>
  );
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-sm bg-danger-soft px-2 py-1.5 text-sm text-danger">
      {children}
    </p>
  );
}
