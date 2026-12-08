import type { Metadata } from "next"
import { CafeMenu } from "@/components/cafe-menu"

export const metadata: Metadata = { title: "Menu — Mekdes Cafe | ontime.et" }

export default function CafeMenuPage() {
  return <CafeMenu />
}
