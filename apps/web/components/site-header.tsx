"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  Menu01Icon,
  Notification01Icon,
  Search01Icon,
  ShoppingBag01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { BrandLogo } from "@/components/brand-logo"
import { useStorefront } from "@/components/storefront-provider"

export interface NavItem {
  id: string
  label: string
  href: string
}

const DEFAULT_NAV: NavItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "foods", label: "Foods", href: "/foods" },
  { id: "cafes", label: "Cafes", href: "/#cafes" },
  { id: "compare", label: "Compare", href: "/#compare" },
]

export interface SiteHeaderProps {
  activeNav?: string
  searchQuery?: string
  onSearchChange?: (value: string) => void
  unreadNotifications?: number
}

export function SiteHeader({
  activeNav,
  searchQuery,
  onSearchChange,
  unreadNotifications = 2,
}: SiteHeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { cartCount, setCartOpen } = useStorefront()

  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [localQuery, setLocalQuery] = React.useState(searchQuery ?? "")

  React.useEffect(() => {
    if (searchQuery !== undefined) {
      setLocalQuery(searchQuery)
    }
  }, [searchQuery])

  const resolvedActiveNav =
    activeNav ?? (pathname.startsWith("/foods") ? "foods" : "home")

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = localQuery.trim()
    setMobileOpen(false)
    router.push(trimmed ? `/foods?q=${encodeURIComponent(trimmed)}` : "/foods")
  }

  function handleQueryInput(value: string) {
    setLocalQuery(value)
    onSearchChange?.(value)
  }

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl">
      <div className="container-page flex h-[76px] items-center gap-3 lg:gap-5">
        <BrandLogo pill />

        <nav className="segmented hidden md:inline-flex" aria-label="Primary">
          {DEFAULT_NAV.map((item) => {
            const isActive = resolvedActiveNav === item.id
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn("segment", isActive && "segment-active")}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <form
          role="search"
          className="relative ml-auto hidden w-full max-w-[280px] lg:block"
          onSubmit={handleSearchSubmit}
        >
          <HugeiconsIcon
            icon={Search01Icon}
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={2}
          />
          <input
            type="search"
            value={localQuery}
            onChange={(e) => handleQueryInput(e.target.value)}
            placeholder="Search chechebsa, coffee…"
            aria-label="Search dishes and cafes"
            className="h-11 w-full rounded-full bg-card pr-4 pl-11 text-sm text-foreground shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04] transition outline-none placeholder:text-muted-foreground focus:ring-4 focus:ring-primary/15"
          />
        </form>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link
            href="/#cafes"
            className="icon-btn hidden sm:grid"
            aria-label="Notifications"
          >
            <HugeiconsIcon
              icon={Notification01Icon}
              className="size-[18px]"
              strokeWidth={1.9}
            />
            {unreadNotifications > 0 && (
              <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-primary ring-2 ring-card" />
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="icon-btn"
            aria-label={`Cart, ${cartCount} items`}
          >
            <HugeiconsIcon
              icon={ShoppingBag01Icon}
              className="size-[18px]"
              strokeWidth={1.9}
            />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground tabular-nums ring-2 ring-background">
                {cartCount}
              </span>
            )}
          </button>

          <Button
            variant="ink"
            className="hidden sm:inline-flex"
            onClick={() => router.push("/login")}
          >
            Sign in
          </Button>

          <button
            type="button"
            className="icon-btn md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <HugeiconsIcon
              icon={mobileOpen ? Cancel01Icon : Menu01Icon}
              className="size-5"
              strokeWidth={2}
            />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="container-page animate-rise pb-5 md:hidden">
          <div className="surface-card space-y-3 p-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={2}
              />
              <input
                type="search"
                value={localQuery}
                onChange={(e) => handleQueryInput(e.target.value)}
                placeholder="Search chechebsa, burger, coffee…"
                className="h-11 w-full rounded-2xl bg-wash pr-4 pl-11 text-sm outline-none placeholder:text-muted-foreground focus:ring-4 focus:ring-primary/15"
              />
            </form>
            <nav className="grid gap-1" aria-label="Mobile">
              {DEFAULT_NAV.map((item) => {
                const isActive = resolvedActiveNav === item.id
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "rounded-2xl px-4 py-3 text-[15px] font-medium transition",
                      isActive
                        ? "bg-ink-surface text-ink-foreground"
                        : "text-foreground hover:bg-wash"
                    )}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
            <div className="flex justify-end border-t border-border pt-3">
              <Button
                variant="ink"
                size="sm"
                className="w-full"
                onClick={() => router.push("/login")}
              >
                Sign in
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
