import type { Metadata } from "next"
import { AuthExperience } from "@/components/auth-experience"

export const metadata: Metadata = {
  title: "Sign in | ontime.et",
  description: "Sign in to order from your campus cafes with ontime.et.",
}

export default function LoginPage() {
  return <AuthExperience />
}
