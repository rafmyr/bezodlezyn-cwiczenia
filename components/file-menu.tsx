"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { S } from "@/lib/strings.pl"
import { cn } from "@/lib/utils"

interface Item {
  label: string
  onSelect: () => void
  tone?: "default" | "danger"
  icon: React.ReactNode
}

function IconNew() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M12 12v6M9 15h6" />
    </svg>
  )
}
function IconDuty() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 10v2l1.5 1" />
    </svg>
  )
}
function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export function FileMenu({
  onLoad,
  onSave,
  onNew,
  onPatient,
}: {
  onLoad: () => void
  onSave: () => void
  onNew: () => void
  onPatient: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const items: Item[] = [
    { label: S.toolbar.load, onSelect: onLoad, icon: <UiIcon name="wczytaj" /> },
    { label: S.toolbar.save, onSelect: onSave, icon: <UiIcon name="zapisz" /> },
    { label: S.toolbar.patient, onSelect: onPatient, icon: <IconDuty /> },
    { label: S.toolbar.newPlan, onSelect: onNew, tone: "danger", icon: <IconNew /> },
  ]

  // Klawiatura wg wzorca menu (audyt UX, U-11): po otwarciu fokus na pierwszej
  // pozycji, strzałki góra/dół z zawijaniem, Home/End, Escape wraca na przycisk.
  useEffect(() => {
    if (!open) return
    const menuItems = () =>
      Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    menuItems()[0]?.focus()
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      const list = menuItems()
      const idx = list.indexOf(document.activeElement as HTMLButtonElement)
      if (e.key === "Escape") {
        setOpen(false)
        rootRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus()
      } else if (e.key === "Tab") {
        // Fokus wychodzi z menu: zamykamy, żeby strzałki nie wciągały go z powrotem.
        setOpen(false)
      } else if (e.key === "ArrowDown") {
        e.preventDefault()
        list[(idx + 1 + list.length) % list.length]?.focus()
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        list[(idx - 1 + list.length) % list.length]?.focus()
      } else if (e.key === "Home") {
        e.preventDefault()
        list[0]?.focus()
      } else if (e.key === "End") {
        e.preventDefault()
        list[list.length - 1]?.focus()
      }
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <Button
        variant="outline"
        className="min-h-11 px-3"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        {S.toolbar.file}
        <IconChevron />
      </Button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-full z-40 mt-1 w-64 rounded-xl border border-border bg-card p-1 shadow-lg"
        >
          {items.map((item, i) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors",
                item.tone === "danger"
                  ? "text-destructive hover:bg-destructive/10"
                  : "text-foreground hover:bg-muted",
                i === items.length - 1 && "mt-1 border-t border-border pt-1",
              )}
            >
              <span className={item.tone === "danger" ? "text-destructive" : "text-muted-foreground"}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
