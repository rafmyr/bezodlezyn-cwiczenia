"use client"

import type { ReactNode } from "react"
import { UiIcon } from "@/components/ui-icon"
import { cn } from "@/lib/utils"

export function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title?: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card p-5 shadow-sm", className)}>
      {(title || description) && (
        <div className="mb-4">
          {title && <h2 className="text-base font-semibold text-card-foreground">{title}</h2>}
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  )
}

// Sekcja zwijana dla rzadziej używanych ustawień. Zamknięta pokazuje krótkie
// podsumowanie (np. "2 wybrane"), żeby użytkownik wiedział, czy warto ją otworzyć.
export function CollapsibleCard({
  title,
  summary,
  defaultOpen = false,
  children,
  className,
}: {
  title: string
  summary?: string
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <details
      open={defaultOpen}
      className={cn("group rounded-xl border border-border bg-card shadow-sm open:pb-5", className)}
    >
      {/* Tytuł sekcji jako nagłówek h3 (wzorzec accordion), żeby drzewo
          nagłówków kroku zawierało sekcje zwijane (audyt UX, U-17). */}
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-5 py-3 text-base font-semibold text-card-foreground hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
        <UiIcon
          name="chevron"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
        />
        <h3 className="flex-1">{title}</h3>
        {summary && <span className="text-sm font-normal text-muted-foreground group-open:hidden">{summary}</span>}
      </summary>
      <div className="px-5 pt-1">{children}</div>
    </details>
  )
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-5 text-muted-foreground">{hint}</p>}
    </div>
  )
}

const fieldBase =
  "w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"

export function TextInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-11", className)} {...props} />
}

export function TextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "min-h-24 resize-y py-2 leading-6", className)} {...props} />
}

export function NativeSelect({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldBase, "h-11 pr-8", className)} {...props}>
      {children}
    </select>
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  id,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  id?: string
  disabled?: boolean
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        checked
          ? "border-primary/40 bg-accent text-accent-foreground"
          : "border-border bg-background text-foreground hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
        )}
        aria-hidden
      >
        {checked && <UiIcon name="gotowe" className="size-3.5" />}
      </span>
      <input
        id={id}
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="leading-5">{label}</span>
    </label>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  ariaLabel?: string
  compact?: boolean
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex flex-wrap gap-1 border border-border bg-muted",
        compact ? "rounded-lg p-0.5" : "rounded-xl p-1",
      )}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg text-sm font-medium transition-colors",
              compact ? "min-h-11 min-w-10 px-3" : "min-h-11 min-w-16 px-4",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  title,
  compact,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  /** Podpowiedź po najechaniu (opis, co przełącznik zmienia). */
  title?: string
  /** Wersja do paska akcji: bez rozciągania na całą szerokość. */
  compact?: boolean
}) {
  return (
    <label
      title={title}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-background pl-3 pr-1",
        compact ? "justify-start" : "justify-between gap-4",
      )}
    >
      <span className="text-sm text-foreground">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        // Cel dotykowy 44 px wokół wizualnego toru 24 px (audyt UX, U-02).
        className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg"
      >
        <span
          aria-hidden
          className={cn("relative block h-6 w-11 rounded-full transition-colors", checked ? "bg-primary" : "bg-input")}
        >
          <span
            className={cn(
              "absolute top-0.5 block size-5 rounded-full bg-background shadow-sm transition-transform",
              checked ? "translate-x-5" : "translate-x-0.5",
            )}
          />
        </span>
      </button>
    </label>
  )
}

export function Badge({
  children,
  tone = "muted",
  className,
}: {
  children: ReactNode
  tone?: "muted" | "primary" | "warning" | "outline"
  className?: string
}) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-accent text-accent-foreground",
    warning: "bg-warning text-warning-foreground border border-warning-border",
    outline: "border border-border text-muted-foreground",
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
