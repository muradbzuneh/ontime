function requestedCallbackPath() {
  if (typeof window === "undefined") {
    return "/"
  }

  const candidate = new URLSearchParams(window.location.search).get(
    "callbackUrl"
  )

  if (!candidate || !candidate.startsWith("/")) {
    return "/"
  }

  const callbackUrl = new URL(candidate, window.location.origin)

  if (callbackUrl.origin !== window.location.origin) {
    return "/"
  }

  return `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`
}

export function getAuthCallbackURL() {
  if (typeof window === "undefined") {
    return "/auth/callback"
  }

  const callbackUrl = new URL("/auth/callback", window.location.origin)
  callbackUrl.searchParams.set("callbackUrl", requestedCallbackPath())
  return callbackUrl.toString()
}

export function getPostLoginPath(user: unknown) {
  const fallback = requestedCallbackPath()

  if (typeof user !== "object" || user === null || !("role" in user)) {
    return fallback
  }

  if (user.role === "CAFE_ADMIN") {
    return "/cafe"
  }

  if (
    user.role === "CUSTOMER" &&
    "onboardingCompleted" in user &&
    user.onboardingCompleted === false
  ) {
    return "/onboarding"
  }

  return fallback
}
