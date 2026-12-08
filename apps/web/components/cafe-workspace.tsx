"use client"

import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  Coffee01Icon,
  Dish01Icon,
  Home01Icon,
  Notification01Icon,
  QrCodeIcon,
  Settings01Icon,
  ShoppingBag01Icon,
  Store01Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"
import { cn } from "@workspace/ui/lib/utils"

type CafeSection = "overview" | "menu" | "scan" | "settlements" | "settings"

const NAV_ITEMS = [
  { label: "Overview", href: "/cafe", icon: Home01Icon, section: "overview" },
  { label: "Orders", href: "/cafe#orders", icon: ShoppingBag01Icon },
  { label: "Menu", href: "/cafe/menu", icon: Dish01Icon, section: "menu" },
  {
    label: "Cafe profile",
    href: "/cafe/settings",
    icon: Store01Icon,
    section: "settings",
  },
  {
    label: "Settlements",
    href: "/cafe/settlements",
    icon: Wallet01Icon,
    section: "settlements",
  },
]

export function CafeWorkspace({
  active,
  children,
  isOpen = true,
  onToggleOpen,
}: {
  active: CafeSection
  children: React.ReactNode
  isOpen?: boolean
  onToggleOpen?: () => void
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[250px] flex-col border-r border-border/70 bg-card px-4 py-6 lg:flex">
        <Link href="/" className="mb-10 flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
            <HugeiconsIcon
              icon={Coffee01Icon}
              className="size-5"
              strokeWidth={1.9}
            />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-[19px] font-bold tracking-[-0.04em]">
              ontime<span className="text-primary">.</span>
            </span>
            <span className="text-[11px] text-muted-foreground">
              CAFE STUDIO
            </span>
          </span>
        </Link>

        <div className="px-3 pb-3 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
          WORKSPACE
        </div>
        <nav className="space-y-1" aria-label="Cafe navigation">
          {NAV_ITEMS.map(({ label, href, icon, section }) => {
            const selected = section === active
            return (
              <Link
                key={label}
                href={href}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition",
                  selected
                    ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                    : "text-muted-foreground hover:bg-wash hover:text-foreground"
                )}
              >
                <HugeiconsIcon
                  icon={icon}
                  className="size-[18px]"
                  strokeWidth={1.8}
                />
                <span>{label}</span>
                {label === "Orders" && (
                  <span className="ml-auto rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-soft-foreground">
                    4
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="mt-8 px-3 pb-3 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
          TOOLS
        </div>
        <nav className="space-y-1" aria-label="Cafe tools">
          <Link
            href="/cafe/scan"
            aria-current={active === "scan" ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition",
              active === "scan"
                ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                : "text-muted-foreground hover:bg-wash hover:text-foreground"
            )}
          >
            <HugeiconsIcon
              icon={QrCodeIcon}
              className="size-[18px]"
              strokeWidth={1.8}
            />
            Pickup scanner
          </Link>
          <Link
            href="/cafe/settings"
            aria-current={active === "settings" ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition",
              active === "settings"
                ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                : "text-muted-foreground hover:bg-wash hover:text-foreground"
            )}
          >
            <HugeiconsIcon
              icon={Settings01Icon}
              className="size-[18px]"
              strokeWidth={1.8}
            />
            Settings
          </Link>
        </nav>

        <div className="mt-auto rounded-[var(--radius-card)] bg-ink-surface p-4 text-ink-foreground">
          <div className="flex items-center gap-2 text-xs font-medium text-white/65">
            <span
              className={cn(
                "size-2 rounded-full",
                isOpen ? "bg-success" : "bg-muted-foreground"
              )}
            />
            {isOpen ? "Your cafe is live" : "Orders are paused"}
          </div>
          <p className="mt-3 font-heading text-[17px] leading-tight font-semibold">
            A smoother lunch rush starts here.
          </p>
          <Link
            href="/cafe"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-bright"
          >
            View today&apos;s orders{" "}
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Link>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl px-2 py-2">
          <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-bright to-primary text-xs font-bold text-primary-foreground">
            MK
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">Mekdes K.</div>
            <div className="text-xs text-muted-foreground">Cafe admin</div>
          </div>
          <Link
            href="/cafe/settings"
            aria-label="Open account settings"
            className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-wash"
          >
            <HugeiconsIcon icon={Settings01Icon} className="size-4" />
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-7 xl:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground lg:hidden">
                <HugeiconsIcon icon={Coffee01Icon} className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold sm:text-[15px]">
                  Mekdes Cafe
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isOpen ? "bg-success" : "bg-muted-foreground"
                    )}
                  />
                  {isOpen ? "Open for orders" : "Paused"}
                  <span className="mx-1">·</span>AAU, Sidist Kilo
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {onToggleOpen && (
                <button
                  type="button"
                  onClick={onToggleOpen}
                  className={cn(
                    "hidden items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition sm:inline-flex",
                    isOpen
                      ? "bg-success-soft text-success"
                      : "bg-wash text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isOpen ? "bg-success" : "bg-muted-foreground"
                    )}
                  />
                  {isOpen ? "Accepting orders" : "Orders paused"}
                </button>
              )}
              <button
                type="button"
                aria-label="Notifications"
                className="relative grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04] transition hover:-translate-y-px"
              >
                <span className="absolute top-2.5 right-2.5 size-1.5 rounded-full bg-primary ring-2 ring-card" />
                <HugeiconsIcon
                  icon={Notification01Icon}
                  className="size-[17px]"
                  strokeWidth={1.9}
                />
              </button>
              <div className="grid size-9 place-items-center rounded-full bg-ink-surface text-xs font-semibold text-ink-foreground sm:hidden">
                MK
              </div>
            </div>
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}
