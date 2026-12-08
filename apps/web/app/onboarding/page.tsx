import type { Metadata } from "next"
import { OnboardingStatus } from "@/components/onboarding-status"

export const metadata: Metadata = {
  title: "Account Onboarding | ontime.et",
  description: "Complete your ontime.et campus account setup.",
}

export default function OnboardingPage() {
  return <OnboardingStatus />
}
