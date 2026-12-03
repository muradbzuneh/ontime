"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BrandLogo } from "@/components/brand-logo"
import { authClient } from "@/lib/auth-client"
import { getPostLoginPath } from "@/lib/auth-routing"

export function AuthCallback() {
  const router = useRouter()
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true

    async function resolveSession() {
      try {
        const result = await authClient.getSession()

        if (!active) return

        if (result.error || !result.data?.user) {
          setError("We couldn’t confirm your sign-in. Please try again.")
          return
        }

        router.replace(getPostLoginPath(result.data.user))
      } catch {
        if (active)
          setError("We couldn’t confirm your sign-in. Please try again.")
      }
    }

    void resolveSession()

    return () => {
      active = false
    }
  }, [router])

  return (
    <main className="grid min-h-svh place-items-center bg-background p-5">
      <section className="w-full max-w-md px-5 py-10 text-center">
        <BrandLogo className="mx-auto mb-10" />
        <div className="mx-auto mb-5 grid size-12 place-items-center rounded-full bg-brand-soft">
          <span className="size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
        </div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {error ? "Sign-in needs another try" : "Getting your table ready…"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {error ?? "We’re taking you to the right place."}
        </p>
        {error && (
          <Link
            href="/login"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-pop)] transition hover:-translate-y-px"
          >
            Return to sign in
          </Link>
        )}
      </section>
    </main>
  )
}
