import type { Metadata } from "next"
import { CafeSettings } from "@/components/cafe-settings"

export const metadata: Metadata = {
  title: "Cafe settings — Mekdes Cafe | ontime.et",
}

export default function CafeSettingsPage() {
  return <CafeSettings />
}
