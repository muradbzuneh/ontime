import type { Metadata } from "next"
import { AuthExperience } from "@/components/auth-experience"

export const metadata: Metadata = {
  title: "Create an account | ontime.et",
  description: "Create your ontime.et customer account.",
}

export default function CreateAccountPage() {
  return <AuthExperience intent="sign-up" />
}
