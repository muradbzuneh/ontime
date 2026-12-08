import type { Metadata } from "next"
import { CafeSettlements } from "@/components/cafe-settlements"

export const metadata: Metadata = {
  title: "Settlements — Mekdes Cafe | ontime.et",
}

export default function CafeSettlementsPage() {
  return <CafeSettlements />
}
