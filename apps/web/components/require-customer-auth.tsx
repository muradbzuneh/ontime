"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  LockPasswordIcon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { authClient } from "@/lib/auth-client"

export interface RequireCustomerAuthProps {
  children: React.ReactNode
  activeNav?: string
}

/**
 * Route-level access control for customer checkout, payment, and order tracking.
 * Redirects unsigned visitors to /login?callbackUrl=... and prevents rendering
 * protected order state until a valid session is present.
 */
export function RequireCustomerAuth({
  children,
  activeNav = "orders",
}: RequireCustomerAuthProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  const callbackParam = encodeURIComponent(pathname || "/checkout")

  React.useEffect(() => {
    if (isPending) return
    if (!user) {
      router.replace(`/login?callbackUrl=${callbackParam}`)
      return
    }
    if ("role" in user && user.role === "CAFE_ADMIN") {
      router.replace("/cafe")
    }
  }, [isPending, user, router, callbackParam])

  if (isPending || !user) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader activeNav={activeNav} />
        <main className="container-page flex flex-1 items-center justify-center py-16">
          <Card className="w-full max-w-md space-y-5 p-7 text-center sm:p-8">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">
              {isPending ? (
                <span className="size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
              ) : (
                <HugeiconsIcon icon={LockPasswordIcon} className="size-5" />
              )}
            </span>

            <div>
              <h1 className="font-heading text-2xl font-bold">
                {isPending
                  ? "Checking your session…"
                  : "Sign in required to continue"}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {isPending
                  ? "Verifying your campus account before opening your order."
                  : "Sign in or create an account to place orders, upload payment proof, and track your pickup QR code."}
              </p>
            </div>

            {!isPending && (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Button
                  variant="brand"
                  onClick={() =>
                    router.push(`/login?callbackUrl=${callbackParam}`)
                  }
                >
                  Sign in
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  render={
                    <Link href={`/create-account?callbackUrl=${callbackParam}`} />
                  }
                >
                  <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
                  Create account
                </Button>
              </div>
            )}
          </Card>
        </main>
        <SiteFooter />
      </div>
    )
  }

  return <>{children}</>
}
