"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  Upload01Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CafeWorkspace } from "@/components/cafe-workspace"
import { cn } from "@workspace/ui/lib/utils"

type StatementStatus = "Pending" | "Proof submitted" | "Settled"
type Statement = {
  id: string
  date: string
  orders: number
  total: number
  status: StatementStatus
}
type CommissionMode = "customer" | "split" | "cafe"
const INITIAL_STATEMENTS: Statement[] = [
  {
    id: "ST-1204",
    date: "Dec 4, 2026",
    orders: 38,
    total: 190,
    status: "Pending",
  },
  {
    id: "ST-1203",
    date: "Dec 3, 2026",
    orders: 44,
    total: 220,
    status: "Proof submitted",
  },
  {
    id: "ST-1202",
    date: "Dec 2, 2026",
    orders: 31,
    total: 155,
    status: "Settled",
  },
  {
    id: "ST-1201",
    date: "Dec 1, 2026",
    orders: 27,
    total: 135,
    status: "Settled",
  },
]

export function CafeSettlements() {
  const [statements, setStatements] = React.useState(INITIAL_STATEMENTS)
  const [mode, setMode] = React.useState<CommissionMode>("split")
  const [selected, setSelected] = React.useState<string | null>("ST-0521")
  const [reference, setReference] = React.useState("")
  const [proofName, setProofName] = React.useState("")
  const [notice, setNotice] = React.useState("")
  const [copied, setCopied] = React.useState(false)

  const billableTotal = statements.reduce(
    (sum, statement) => sum + statement.total,
    0
  )
  const owedTotal = statements
    .filter((statement) => statement.status === "Pending")
    .reduce((sum, statement) => sum + statement.total, 0)
  const activeStatement = statements.find(
    (statement) => statement.id === selected
  )

  function submitProof(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeStatement) return
    if (!reference.trim() || !proofName) {
      setNotice("Add the bank reference and payment proof to continue.")
      return
    }
    setStatements((current) =>
      current.map((statement) =>
        statement.id === activeStatement.id
          ? { ...statement, status: "Proof submitted" }
          : statement
      )
    )
    setNotice(`Payment proof submitted for ${activeStatement.id}.`)
    setSelected(null)
    setReference("")
    setProofName("")
  }

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText("1000123456789")
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setNotice(
        "Copy was blocked by this browser. Select the account number to copy it manually."
      )
    }
  }

  return (
    <CafeWorkspace active="settlements">
      <main className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 xl:px-10">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-primary">
            TRANSPARENT, EVERY DAY
          </div>
          <h1 className="mt-2 font-heading text-[36px] font-semibold tracking-[-0.045em]">
            Settlements
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your nightly ontime.et commission statements and payment history.
          </p>
        </div>

        <section className="mt-7 grid gap-3 sm:grid-cols-3">
          <SettlementMetric
            label="Outstanding"
            value={`ETB ${owedTotal.toFixed(2)}`}
            detail="Needs payment"
            tone="warning"
          />
          <SettlementMetric
            label="Commission this period"
            value={`ETB ${billableTotal.toFixed(2)}`}
            detail={`${statements.reduce((sum, statement) => sum + statement.orders, 0)} billable orders · ETB 5 each`}
            tone="brand"
          />
          <SettlementMetric
            label="Next cutoff"
            value="10:00 PM"
            detail="Africa / Addis Ababa (EAT)"
            tone="info"
          />
        </section>

        {notice && (
          <div
            role="status"
            className={cn(
              "mt-5 rounded-2xl px-4 py-3 text-sm font-medium",
              notice.startsWith("Payment proof")
                ? "bg-success-soft text-success"
                : "bg-warning-soft text-warning"
            )}
          >
            {notice}
            <button
              type="button"
              className="ml-3 underline"
              onClick={() => setNotice("")}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-7 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    YOUR COMMISSION PLAN
                  </div>
                  <h2 className="mt-1 font-heading text-xl font-semibold">
                    Choose how the 5 ETB fee is covered
                  </h2>
                </div>
                <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-soft-foreground">
                  ETB 5 / order
                </span>
              </div>
              <div className="mt-4 grid gap-2 md:grid-cols-3">
                {(
                  [
                    {
                      id: "customer",
                      title: "Customer pays",
                      detail: "Added at customer checkout",
                    },
                    {
                      id: "split",
                      title: "50 / 50 split",
                      detail: "ETB 2.50 each",
                    },
                    {
                      id: "cafe",
                      title: "Cafe absorbs",
                      detail: "Deducted from your payout",
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setMode(option.id)}
                    aria-pressed={mode === option.id}
                    className={cn(
                      "rounded-[var(--radius-inner)] border p-4 text-left transition",
                      mode === option.id
                        ? "border-primary bg-brand-soft/70 ring-2 ring-primary/15"
                        : "border-border bg-card hover:bg-wash"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                      {option.title}
                      <span
                        className={cn(
                          "grid size-4 place-items-center rounded-full border",
                          mode === option.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border"
                        )}
                      >
                        {mode === option.id && (
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            className="size-3.5"
                          />
                        )}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {option.detail}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Selection is a local preview; your saved cafe agreement
                determines the live commission mode.
              </p>
            </Card>

            <Card
              id="settlement-history"
              className="mt-5 overflow-hidden rounded-[var(--radius-card)] border-0 p-0 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-end sm:px-6 sm:pt-6">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    DAILY STATEMENTS
                  </div>
                  <h2 className="mt-1 font-heading text-xl font-semibold">
                    Settlement history
                  </h2>
                </div>
                <span className="text-xs text-muted-foreground">
                  Generated nightly at 10:00 PM EAT
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-y border-border/70 bg-wash/70 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
                      <th className="px-6 py-3">STATEMENT</th>
                      <th className="px-4 py-3">ORDERS</th>
                      <th className="px-4 py-3">COMMISSION</th>
                      <th className="px-4 py-3">STATUS</th>
                      <th className="px-6 py-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statements.map((statement) => (
                      <tr
                        key={statement.id}
                        className="border-b border-border/60 last:border-0"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold">{statement.date}</div>
                          <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            {statement.id}
                          </div>
                        </td>
                        <td className="px-4 py-4 font-mono">
                          {statement.orders}
                        </td>
                        <td className="px-4 py-4 font-mono font-semibold">
                          ETB {statement.total.toFixed(2)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
                              statement.status === "Settled"
                                ? "bg-success-soft text-success"
                                : statement.status === "Proof submitted"
                                  ? "bg-info-soft text-info"
                                  : "bg-warning-soft text-warning"
                            )}
                          >
                            {statement.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {statement.status === "Pending" ? (
                            <Button
                              size="sm"
                              variant="brand"
                              onClick={() => {
                                setSelected(statement.id)
                                setNotice("")
                              }}
                            >
                              Pay now{" "}
                              <HugeiconsIcon
                                icon={ArrowUpRight01Icon}
                                className="size-3.5"
                              />
                            </Button>
                          ) : statement.status === "Settled" ? (
                            <span className="text-xs text-muted-foreground">
                              Complete
                            </span>
                          ) : (
                            <span className="text-xs text-info">
                              Under review
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>

          <aside className="space-y-4">
            {activeStatement && (
              <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-lift)] sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-brand-soft text-primary">
                    <HugeiconsIcon icon={Wallet01Icon} className="size-5" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold tracking-[0.12em] text-primary">
                      PAY STATEMENT
                    </div>
                    <h2 className="font-heading text-lg font-semibold">
                      {activeStatement.date}
                    </h2>
                  </div>
                </div>
                <div className="mt-4 rounded-[var(--radius-inner)] bg-ink-surface p-4 text-ink-foreground">
                  <div className="text-xs text-white/60">Amount due</div>
                  <div className="mt-1 font-mono text-2xl font-semibold">
                    ETB {activeStatement.total.toFixed(2)}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    {activeStatement.orders} orders × ETB 5.00
                  </div>
                </div>
                <div className="mt-4 rounded-[var(--radius-inner)] bg-wash p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Bank</span>
                    <span className="font-semibold">
                      Commercial Bank of Ethiopia
                    </span>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    ontime.et settlement account
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold">
                      1000 1234 56789
                    </span>
                    <button
                      type="button"
                      onClick={copyAccount}
                      aria-label="Copy bank account number"
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-muted-foreground"
                    >
                      <HugeiconsIcon icon={Copy01Icon} className="size-4" />
                    </button>
                  </div>
                  {copied && (
                    <div className="mt-2 text-[11px] font-medium text-success">
                      Account number copied
                    </div>
                  )}
                </div>
                <form onSubmit={submitProof} className="mt-4 space-y-3">
                  <label className="block text-xs font-medium text-muted-foreground">
                    Bank transaction reference
                    <input
                      required
                      value={reference}
                      onChange={(event) => setReference(event.target.value)}
                      placeholder="e.g. FT2505210012"
                      className="mt-1.5 h-10 w-full rounded-2xl bg-wash px-3 text-sm text-foreground outline-none focus:ring-4 focus:ring-primary/15"
                    />
                  </label>
                  <label className="block cursor-pointer rounded-2xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground transition hover:border-primary/40 hover:bg-brand-soft/40">
                    <HugeiconsIcon
                      icon={Upload01Icon}
                      className="mr-1 inline size-4"
                    />
                    {proofName || "Attach payment screenshot"}
                    <input
                      required
                      type="file"
                      accept="image/*,.pdf"
                      className="sr-only"
                      onChange={(event) =>
                        setProofName(event.target.files?.[0]?.name ?? "")
                      }
                    />
                  </label>
                  <Button type="submit" variant="brand" className="w-full">
                    Submit payment proof{" "}
                    <HugeiconsIcon
                      icon={ArrowUpRight01Icon}
                      className="size-4"
                    />
                  </Button>
                </form>
              </Card>
            )}

            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                HOW COMMISSION WORKS
              </div>
              <h3 className="mt-1 font-heading text-lg font-semibold">
                A clear daily close
              </h3>
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-muted-foreground">
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-primary">
                    01
                  </span>
                  Each billable order adds a flat ETB 5.00 commission.
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-primary">
                    02
                  </span>
                  Your daily statement is created at 10:00 PM Addis Ababa time.
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-primary">
                    03
                  </span>
                  Upload your transfer proof and track it here until settled.
                </li>
              </ul>
              <a
                href="#settlement-history"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                Read settlement details{" "}
                <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
              </a>
            </Card>
          </aside>
        </div>
      </main>
    </CafeWorkspace>
  )
}

function SettlementMetric({
  label,
  value,
  detail,
  tone,
}: {
  label: string
  value: string
  detail: string
  tone: "warning" | "brand" | "info"
}) {
  const styles = {
    warning: "text-warning",
    brand: "text-primary",
    info: "text-info",
  }
  return (
    <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div
        className={cn(
          "mt-2 font-mono text-[26px] font-semibold tracking-[-0.05em]",
          styles[tone]
        )}
      >
        {value}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{detail}</div>
    </Card>
  )
}
