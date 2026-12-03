import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"
import { BrandLogo } from "@/components/brand-logo"

const FOOTER_GROUPS = [
  {
    title: "Order",
    links: [
      { label: "Home", href: "/" },
      { label: "Explore foods", href: "/foods" },
      { label: "Compare cafes", href: "/#compare" },
      { label: "Partner cafes", href: "/#cafes" },
    ],
  },
  {
    title: "Partner Cafes",
    links: [
      { label: "Live Operations Board", href: "/#cafes" },
      { label: "QR Pickup Verification", href: "/#cafes" },
      { label: "Nightly 10 PM Settlements", href: "/#cafes" },
    ],
  },
  {
    title: "Campus Flow",
    links: [
      { label: "ASAP vs Scheduled Pickup", href: "/#compare" },
      { label: "Direct Bank & Telebirr", href: "/#cafes" },
      { label: "Verified Student Reviews", href: "/" },
    ],
  },
] as const

export function SiteFooter() {
  return (
    <footer className="container-page mt-20 pb-8">
      <div className="surface-dark relative grid gap-10 overflow-hidden p-8 sm:p-10 lg:grid-cols-[1.45fr_1fr_1fr_1fr]">
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full opacity-25 blur-3xl"
          style={{ background: "var(--gradient-brand)" }}
        />

        <div className="relative">
          <BrandLogo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            Campus food pre-ordering &amp; live queue ETAs built for Ethiopian
            universities — order between classes, pay directly, pick up on time.
          </p>
          <Link
            href="/foods"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-obsidian shadow-[var(--shadow-pop)] transition hover:bg-white/90"
          >
            Browse foods
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
          </Link>
        </div>

        {FOOTER_GROUPS.map((group) => (
          <div key={group.title} className="relative">
            <p className="mb-4 text-[13px] font-medium text-white/45">
              {group.title}
            </p>
            <ul className="space-y-3 text-sm">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-white/75 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-5 text-xs text-muted-foreground">
        <p>ontime.et · Campus Food Pre-Ordering</p>
        <p className="font-mono">Africa/Addis_Ababa · ETB</p>
      </div>
    </footer>
  )
}
