"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Key01Icon,
  LockPasswordIcon,
  Logout01Icon,
  Mail01Icon,
  UserIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { BrandLogo } from "@/components/brand-logo"
import { authClient } from "@/lib/auth-client"
import { getAuthCallbackURL, getPostLoginPath } from "@/lib/auth-routing"

type AuthMethod = "password" | "otp"
type FormStep = "email" | "code"

export function AuthExperience({
  intent = "sign-in",
}: {
  intent?: "sign-in" | "sign-up"
}) {
  const router = useRouter()
  const { data: activeSession } = authClient.useSession()

  const [authMethod, setAuthMethod] = React.useState<AuthMethod>("password")
  const [step, setStep] = React.useState<FormStep>("email")
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [otp, setOtp] = React.useState("")
  const [isBusy, setIsBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)

  const isSignUp = intent === "sign-up"

  function handleError(message: string | undefined) {
    setError(
      message ?? "We couldn’t sign you in. Check your details and try again."
    )
  }

  function handleMethodChange(value: string) {
    if (value !== "password" && value !== "otp") return
    setAuthMethod(value)
    setStep("email")
    setOtp("")
    setError(null)
    setNotice(null)
  }

  async function sendCode() {
    const normalizedEmail = email.trim()
    if (!normalizedEmail) {
      setError("Please enter your email address.")
      return
    }

    setError(null)
    setNotice(null)
    setIsBusy(true)

    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "sign-in",
      })

      if (result.error) {
        handleError(result.error.message)
        return
      }

      setStep("code")
      setNotice(`A six-digit code is on its way to ${normalizedEmail}.`)
    } catch {
      handleError(undefined)
    } finally {
      setIsBusy(false)
    }
  }

  async function submitPasswordAuth() {
    const normalizedName = name.trim()
    const normalizedEmail = email.trim()

    if (isSignUp && normalizedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).")
      return
    }

    if (!normalizedEmail) {
      setError("Please enter a valid email address.")
      return
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.")
      return
    }

    setIsBusy(true)

    try {
      const callbackURL = getAuthCallbackURL()
      const result = isSignUp
        ? await authClient.signUp.email({
            name: normalizedName,
            email: normalizedEmail,
            password,
            callbackURL,
          })
        : await authClient.signIn.email({
            email: normalizedEmail,
            password,
            callbackURL,
          })

      if (result.error) {
        handleError(result.error.message)
        return
      }

      router.replace(getPostLoginPath(result.data?.user))
      router.refresh()
    } catch {
      handleError(undefined)
    } finally {
      setIsBusy(false)
    }
  }

  async function submitOtpAuth() {
    const normalizedEmail = email.trim()

    if (step === "email") {
      if (isSignUp && name.trim().length < 2) {
        setError("Please enter your full name (at least 2 characters).")
        return
      }
      await sendCode()
      return
    }

    setIsBusy(true)

    try {
      const result = await authClient.signIn.emailOtp({
        email: normalizedEmail,
        otp,
        callbackURL: getAuthCallbackURL(),
        ...(isSignUp ? { name: name.trim() } : {}),
      })

      if (result.error) {
        handleError(result.error.message)
        return
      }

      router.replace(getPostLoginPath(result.data?.user))
      router.refresh()
    } catch {
      handleError(undefined)
    } finally {
      setIsBusy(false)
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (authMethod === "password") {
      await submitPasswordAuth()
      return
    }

    await submitOtpAuth()
  }

  async function signInWithGoogle() {
    setError(null)
    setNotice(null)
    setIsBusy(true)

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: getAuthCallbackURL(),
      })

      if (result.error) {
        handleError(result.error.message)
        setIsBusy(false)
      }
    } catch {
      handleError(undefined)
      setIsBusy(false)
    }
  }

  async function handleSignOut() {
    setError(null)
    setNotice(null)
    setIsBusy(true)
    try {
      await authClient.signOut()
      router.refresh()
    } finally {
      setIsBusy(false)
    }
  }

  const [callbackSearch, setCallbackSearch] = React.useState("")

  React.useEffect(() => {
    const callbackUrl = new URLSearchParams(window.location.search).get(
      "callbackUrl"
    )
    if (callbackUrl && callbackUrl.startsWith("/")) {
      setCallbackSearch(`?callbackUrl=${encodeURIComponent(callbackUrl)}`)
    }
  }, [])

  const alternateHref = `${isSignUp ? "/login" : "/create-account"}${callbackSearch}`

  return (
    <main className="min-h-svh bg-background px-5 py-6 sm:px-8 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <BrandLogo size="md" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-wash hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
          <span className="hidden sm:inline">Back to browsing</span>
          <span className="sm:hidden">Browse</span>
        </Link>
      </header>

      <section className="mx-auto flex min-h-[calc(100svh-6rem)] w-full max-w-[420px] flex-col justify-center py-12">
        <div className="mb-8 text-center">
          <p className="mb-3 text-xs font-bold tracking-[0.16em] text-primary uppercase">
            Your next meal, on time
          </p>
          <h1 className="font-heading text-4xl leading-[1.04] font-bold tracking-[-0.045em] text-foreground sm:text-[2.75rem]">
            {isSignUp ? "Join the good-food side." : "Good food is closer."}
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-[15px] leading-6 text-muted-foreground">
            {isSignUp
              ? "Create your customer account and make your campus breaks count."
              : "Sign in with your customer or invited cafe account. We’ll take you to the right place."}
          </p>
        </div>

        {activeSession?.user && (
          <div className="mb-6 rounded-2xl bg-card p-4 shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.05]">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Active session
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Signed in as {activeSession.user.name} ({activeSession.user.email})
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="brand"
                size="sm"
                onClick={() =>
                  router.push(getPostLoginPath(activeSession.user))
                }
              >
                Continue to account
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={handleSignOut}
              >
                <HugeiconsIcon icon={Logout01Icon} className="size-3.5" />
                Sign out
              </Button>
            </div>
          </div>
        )}

        {step === "email" && (
          <Button
            type="button"
            variant="ink"
            size="lg"
            className="w-full"
            disabled={isBusy}
            onClick={signInWithGoogle}
          >
            <Image
              src="/google-g-logo.png"
              alt=""
              width={20}
              height={20}
              className="size-5 rounded-full bg-white p-0.5"
            />
            {isSignUp ? "Sign up with Google" : "Continue with Google"}
          </Button>
        )}

        {step === "email" && (
          <div className="my-6 flex items-center gap-3 text-xs font-medium text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or continue with email
            <span className="h-px flex-1 bg-border" />
          </div>
        )}

        {step === "email" && (
          <Tabs
            value={authMethod}
            onValueChange={handleMethodChange}
            className="mb-5"
          >
            <TabsList variant="segmented" className="grid w-full grid-cols-2">
              <TabsTrigger value="password">
                <HugeiconsIcon icon={LockPasswordIcon} className="size-4" />
                Password
              </TabsTrigger>
              <TabsTrigger value="otp">
                <HugeiconsIcon icon={Key01Icon} className="size-4" />
                Email code
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {authMethod === "otp" && step === "code" && (
          <button
            type="button"
            onClick={() => {
              setStep("email")
              setOtp("")
              setError(null)
              setNotice(null)
            }}
            className="mb-5 inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-muted-foreground transition hover:bg-wash hover:text-foreground"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            Change email
          </button>
        )}

        <form onSubmit={submit} className="space-y-4">
          {authMethod === "otp" && step === "code" ? (
            <div className="space-y-3">
              <div>
                <label
                  className="text-sm font-semibold"
                  htmlFor="verification-code"
                >
                  Enter your six-digit code
                </label>
                <p className="mt-1 text-sm text-muted-foreground">
                  We sent a code to{" "}
                  <span className="font-medium text-foreground">{email}</span>.
                </p>
              </div>
              <Input
                id="verification-code"
                name="verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                aria-label="Six-digit verification code"
                className="h-14 rounded-2xl bg-card text-center text-2xl font-semibold tracking-[0.65em] tabular-nums"
                required
              />
              <button
                type="button"
                disabled={isBusy}
                onClick={sendCode}
                className="text-sm font-semibold text-primary transition hover:text-brand-deep disabled:opacity-50"
              >
                Send a new code
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {isSignUp && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold" htmlFor="name">
                    Your name
                  </label>
                  <div className="relative">
                    <HugeiconsIcon
                      icon={UserIcon}
                      className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Abebe Kebede"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="h-12 rounded-2xl bg-card pl-11"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold" htmlFor="email">
                  Email address
                </label>
                <div className="relative">
                  <HugeiconsIcon
                    icon={Mail01Icon}
                    className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@university.edu.et"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-12 rounded-2xl bg-card pl-11"
                    required
                  />
                </div>
              </div>

              {authMethod === "password" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold" htmlFor="password">
                      Password
                    </label>
                    {isSignUp && (
                      <span className="text-xs text-muted-foreground">
                        Min. 8 characters
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <HugeiconsIcon
                      icon={LockPasswordIcon}
                      className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        isSignUp ? "new-password" : "current-password"
                      }
                      placeholder={
                        isSignUp ? "Create a strong password" : "••••••••"
                      }
                      minLength={8}
                      maxLength={128}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-12 rounded-2xl bg-card pr-11 pl-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground transition hover:bg-wash hover:text-foreground"
                    >
                      <HugeiconsIcon
                        icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                        className="size-[18px]"
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-destructive-soft px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success"
            >
              {notice}
            </p>
          )}

          <Button
            type="submit"
            variant="brand"
            size="lg"
            className="w-full"
            disabled={
              isBusy ||
              (authMethod === "otp" && step === "code" && otp.length !== 6)
            }
          >
            {isBusy
              ? "Please wait…"
              : authMethod === "password"
                ? isSignUp
                  ? "Create account"
                  : "Sign in"
                : step === "code"
                  ? "Verify and continue"
                  : isSignUp
                    ? "Create account with code"
                    : "Send me a sign-in code"}
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          {isSignUp ? "Already have an account? " : "New to ontime.et? "}
          <Link
            href={alternateHref}
            className="font-semibold text-primary transition hover:text-brand-deep"
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>

      <footer className="mx-auto w-full max-w-6xl text-center text-xs text-muted-foreground">
        © 2026 ontime.et
      </footer>
    </main>
  )
}
