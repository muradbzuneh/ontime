import type { Metadata } from "next"
import { CafeDashboard } from "@/components/cafe-dashboard"

export const metadata: Metadata = {
  title: "Cafe Dashboard — ontime.et",
  description: "Manage orders and pickup activity for your cafe.",
}

export default function CafePage() {
  return <CafeDashboard />
}
