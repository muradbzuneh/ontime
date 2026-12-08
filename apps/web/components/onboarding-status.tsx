"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Logout01Icon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { BrandLogo } from "@/components/brand-logo"
import { authClient } from "@/lib/auth-client"

export function OnboardingStatus() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [signingOut, setSigningOut] = React.useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await authClient.signOut()
      router.replace("/login")
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="min-h-svh bg-background px-5 py-6 sm:px-8 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <BrandLogo size="md" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-wash hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
          Back to browsing
        </Link>
      </header>

      <section className="mx-auto flex min-h-[calc(100svh-8rem)] w-full max-w-xl flex-col justify-center py-10">
        <Card className="p-7 sm:p-9">
          {isPending ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-brand-soft">
                <span className="size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                Loading your account session…
              </p>
            </div>
          ) : session?.user ? (
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Badge variant="brand">Authenticated</Badge>
                  <h1 className="mt-3 font-heading text-3xl font-bold tracking-[-0.035em] text-foreground">
                    Welcome, {session.user.name}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Your account and Better Auth session are active in
                    PostgreSQL. Campus profile onboarding will connect once the
                    customer profile API module is enabled.
                  </p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-success-soft text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-6"
                  />
                </span>
              </div>

              <dl className="grid gap-3 rounded-2xl bg-wash p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {session.user.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Role</dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                    {session.user.role ?? "CUSTOMER"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">User ID</dt>
                  <dd className="mt-0.5 truncate font-mono text-xs text-foreground">
                    {session.user.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Onboarding</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {session.user.onboardingCompleted ? "Completed" : "Pending"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="brand"
                  size="lg"
                  onClick={() => router.push("/")}
                >
                  Browse campus food
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  disabled={signingOut}
                  onClick={handleSignOut}
                >
                  <HugeiconsIcon icon={Logout01Icon} className="size-4" />
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4 text-center">
              <h1 className="font-heading text-2xl font-bold tracking-tight">
                Sign in to continue
              </h1>
              <p className="text-sm text-muted-foreground">
                We couldn&apos;t find an active session. Sign in or create an
                account to continue.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <Button variant="brand" onClick={() => router.push("/login")}>
                  Sign in
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push("/create-account")}
                >
                  Create account
                </Button>
              </div>
            </div>
          )}
        </Card>
      </section>
    </main>
  )
}
