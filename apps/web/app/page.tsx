import type { Metadata } from "next"
import { StorefrontHome } from "@/components/storefront-home"

export const metadata: Metadata = {
  title: "ontime.et — Campus Food Pre-Ordering & Live Pickup",
  description:
    "Skip the physical line at university cafes. Compare dishes across partnered cafes, pay directly, and pick up on time.",
}

export default function HomePage() {
  return <StorefrontHome />
}
