import type { Metadata } from "next"
import { AuthCallback } from "@/components/auth-callback"

export const metadata: Metadata = {
  title: "Signing you in | ontime.et",
}

export default function AuthCallbackPage() {
  return <AuthCallback />
}
