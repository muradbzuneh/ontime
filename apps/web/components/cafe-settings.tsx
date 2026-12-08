"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  CreditCardIcon,
  Image01Icon,
  Location01Icon,
  Store01Icon,
  Time01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CafeWorkspace } from "@/components/cafe-workspace"
import { cn } from "@workspace/ui/lib/utils"

type PaymentAccount = {
  id: number
  provider: string
  holder: string
  number: string
  active: boolean
}
const INITIAL_ACCOUNTS: PaymentAccount[] = [
  {
    id: 1,
    provider: "Commercial Bank of Ethiopia",
    holder: "Mekdes Cafe",
    number: "1000 2234 5678",
    active: true,
  },
  {
    id: 2,
    provider: "Telebirr",
    holder: "Mekdes K.",
    number: "0911 234 567",
    active: true,
  },
]

export function CafeSettings() {
  const [isOpen, setIsOpen] = React.useState(true)
  const [saved, setSaved] = React.useState(false)
  const [accounts, setAccounts] = React.useState(INITIAL_ACCOUNTS)
  const [showAccountForm, setShowAccountForm] = React.useState(false)
  const [logoName, setLogoName] = React.useState("")
  const [coverName, setCoverName] = React.useState("")

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2600)
  }

  function addAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const account: PaymentAccount = {
      id: Date.now(),
      provider: String(form.get("provider")),
      holder: String(form.get("holder")),
      number: String(form.get("number")),
      active: true,
    }
    setAccounts((current) => [...current, account])
    setShowAccountForm(false)
    event.currentTarget.reset()
  }

  return (
    <CafeWorkspace
      active="settings"
      isOpen={isOpen}
      onToggleOpen={() => setIsOpen((value) => !value)}
    >
      <main className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 xl:px-10">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-primary">
            MAKE IT YOURS
          </div>
          <h1 className="mt-2 font-heading text-[36px] font-semibold tracking-[-0.045em]">
            Cafe settings
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage the details customers see and how your kitchen runs.
          </p>
        </div>

        {saved && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success"
          >
            <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" />
            Cafe details saved on this device.
          </div>
        )}

        <div className="mt-7 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-5">
            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-brand-soft text-primary">
                  <HugeiconsIcon icon={Store01Icon} className="size-5" />
                </span>
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    PUBLIC PROFILE
                  </div>
                  <h2 className="font-heading text-xl font-semibold">
                    Cafe information
                  </h2>
                </div>
              </div>
              <form
                onSubmit={saveProfile}
                className="grid gap-4 sm:grid-cols-2"
              >
                <Field
                  label="Cafe name"
                  name="name"
                  defaultValue="Mekdes Cafe"
                />
                <label className="text-xs font-medium text-muted-foreground">
                  Campus location
                  <div className="relative mt-1.5">
                    <HugeiconsIcon
                      icon={Location01Icon}
                      className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      required
                      name="location"
                      defaultValue="AAU, Sidist Kilo"
                      className="h-11 w-full rounded-2xl bg-wash pr-4 pl-10 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                    />
                  </div>
                </label>
                <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
                  Short description
                  <textarea
                    name="description"
                    defaultValue="Fresh Ethiopian favorites, made with care. Find us near the main library."
                    rows={3}
                    className="mt-1.5 w-full resize-y rounded-2xl bg-wash px-4 py-3 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                  />
                </label>
                <ImageUpload
                  label="Cafe logo"
                  fileName={logoName}
                  onChange={setLogoName}
                />
                <ImageUpload
                  label="Cover photo"
                  fileName={coverName}
                  onChange={setCoverName}
                />
                <Button type="submit" variant="brand" className="sm:col-span-2">
                  Save cafe profile
                </Button>
              </form>
            </Card>

            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-info-soft text-info">
                  <HugeiconsIcon icon={Time01Icon} className="size-5" />
                </span>
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    KITCHEN OPERATIONS
                  </div>
                  <h2 className="font-heading text-xl font-semibold">
                    Hours and preparation
                  </h2>
                </div>
              </div>
              <form onSubmit={saveProfile} className="space-y-5">
                <div>
                  <div className="mb-2 text-xs font-semibold text-muted-foreground">
                    OPENING HOURS · AFRICA / ADDIS ABABA
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="text-xs text-muted-foreground">
                      Opens
                      <input
                        type="time"
                        defaultValue="08:00"
                        className="mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                      />
                    </label>
                    <label className="text-xs text-muted-foreground">
                      Closes
                      <input
                        type="time"
                        defaultValue="20:00"
                        className="mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                      />
                    </label>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Concurrent kitchen orders
                    <input
                      type="number"
                      min="1"
                      max="100"
                      defaultValue="12"
                      className="mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 font-mono text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                    />
                    <span className="mt-1 block text-[11px] font-normal">
                      Maximum orders your kitchen can handle at once.
                    </span>
                  </label>
                  <label className="text-xs font-medium text-muted-foreground">
                    Almost-ready lead time (minutes)
                    <input
                      type="number"
                      min="1"
                      max="60"
                      defaultValue="5"
                      className="mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 font-mono text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                    />
                    <span className="mt-1 block text-[11px] font-normal">
                      Notify customers this many minutes before ready.
                    </span>
                  </label>
                </div>
                <Button type="submit" variant="brand">
                  Save kitchen settings
                </Button>
              </form>
            </Card>

            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-success-soft text-success">
                    <HugeiconsIcon icon={CreditCardIcon} className="size-5" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                      CUSTOMER PAYMENT
                    </div>
                    <h2 className="font-heading text-xl font-semibold">
                      Bank & Telebirr accounts
                    </h2>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowAccountForm((value) => !value)}
                >
                  <HugeiconsIcon icon={Add01Icon} className="size-4" />
                  Add account
                </Button>
              </div>
              <div className="mt-4 space-y-3">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex flex-wrap items-center gap-3 rounded-[var(--radius-inner)] bg-wash p-4"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card text-primary">
                      <HugeiconsIcon icon={CreditCardIcon} className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">
                        {account.provider}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {account.holder} ·{" "}
                        <span className="font-mono">{account.number}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAccounts((current) =>
                          current.map((entry) =>
                            entry.id === account.id
                              ? { ...entry, active: !entry.active }
                              : entry
                          )
                        )
                      }
                      aria-pressed={account.active}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[11px] font-semibold",
                        account.active
                          ? "bg-success-soft text-success"
                          : "bg-card text-muted-foreground"
                      )}
                    >
                      {account.active ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${account.provider} account`}
                      onClick={() =>
                        setAccounts((current) =>
                          current.filter((entry) => entry.id !== account.id)
                        )
                      }
                      className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-destructive"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
              {showAccountForm && (
                <form
                  onSubmit={addAccount}
                  className="mt-4 grid gap-3 rounded-[var(--radius-inner)] border border-border p-4 sm:grid-cols-3"
                >
                  <label className="text-xs text-muted-foreground">
                    Provider
                    <input
                      name="provider"
                      required
                      placeholder="Bank or Telebirr"
                      className="mt-1.5 h-10 w-full rounded-xl bg-wash px-3 text-sm text-foreground outline-none"
                    />
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Account holder
                    <input
                      name="holder"
                      required
                      placeholder="Cafe account name"
                      className="mt-1.5 h-10 w-full rounded-xl bg-wash px-3 text-sm text-foreground outline-none"
                    />
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Account number
                    <input
                      name="number"
                      required
                      placeholder="Account number"
                      className="mt-1.5 h-10 w-full rounded-xl bg-wash px-3 font-mono text-sm text-foreground outline-none"
                    />
                  </label>
                  <div className="flex gap-2 sm:col-span-3">
                    <Button type="submit" size="sm" variant="brand">
                      Save account
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowAccountForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>

          <aside className="space-y-4">
            <Card className="rounded-[var(--radius-card)] border-0 bg-ink-surface p-5 text-ink-foreground shadow-[var(--shadow-card)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-white/55">
                    ORDER AVAILABILITY
                  </div>
                  <h2 className="mt-1 font-heading text-xl font-semibold">
                    {isOpen ? "Your cafe is open" : "Orders are paused"}
                  </h2>
                </div>
                <span
                  className={cn(
                    "mt-1 size-2.5 rounded-full",
                    isOpen ? "bg-success" : "bg-warning"
                  )}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/60">
                {isOpen
                  ? "Customers can browse your menu and place new orders."
                  : "Customers can still see your cafe, but new orders are paused."}
              </p>
              <button
                type="button"
                onClick={() => setIsOpen((value) => !value)}
                aria-pressed={isOpen}
                className={cn(
                  "mt-4 w-full rounded-full px-4 py-2.5 text-xs font-semibold transition",
                  isOpen
                    ? "bg-white/10 text-white hover:bg-white/15"
                    : "bg-brand-bright text-ink-surface hover:brightness-110"
                )}
              >
                {isOpen ? "Pause new orders" : "Open for orders"}
              </button>
            </Card>
            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                PROFILE COMPLETION
              </div>
              <div className="mt-2 flex items-end justify-between">
                <span className="font-heading text-3xl font-semibold">83%</span>
                <span className="text-xs text-muted-foreground">
                  5 of 6 steps
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-wash">
                <div className="h-full w-[83%] rounded-full bg-primary" />
              </div>
              <ul className="mt-4 space-y-2 text-xs">
                <li className="flex items-center gap-2 text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-4"
                  />
                  Cafe name and location
                </li>
                <li className="flex items-center gap-2 text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-4"
                  />
                  Opening hours set
                </li>
                <li className="flex items-center gap-2 text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-4"
                  />
                  Payment accounts added
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-4 rounded-full border border-border" />
                  Add a cafe cover photo
                </li>
              </ul>
            </Card>
          </aside>
        </div>
      </main>
    </CafeWorkspace>
  )
}

function Field({
  label,
  name,
  defaultValue,
}: {
  label: string
  name: string
  defaultValue: string
}) {
  return (
    <label className="text-xs font-medium text-muted-foreground">
      {label}
      <input
        required
        name={name}
        defaultValue={defaultValue}
        className="mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
      />
    </label>
  )
}

function ImageUpload({
  label,
  fileName,
  onChange,
}: {
  label: string
  fileName: string
  onChange: (name: string) => void
}) {
  return (
    <label className="text-xs font-medium text-muted-foreground">
      {label}
      <span className="mt-1.5 flex h-11 cursor-pointer items-center gap-2 rounded-2xl bg-wash px-4 text-sm text-muted-foreground transition hover:bg-brand-soft/60">
        <HugeiconsIcon icon={Image01Icon} className="size-4 shrink-0" />
        <span className="truncate">{fileName || "Choose image"}</span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => onChange(event.target.files?.[0]?.name ?? "")}
        />
      </span>
    </label>
  )
}
