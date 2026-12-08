import type { Metadata } from "next"
import { CafeScanner } from "@/components/cafe-scanner"

export const metadata: Metadata = {
  title: "Pickup scanner — Mekdes Cafe | ontime.et",
}

export default function CafeScanPage() {
  return <CafeScanner />
}
