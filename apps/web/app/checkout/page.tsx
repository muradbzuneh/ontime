import type { Metadata } from "next"
import { CheckoutView } from "@/components/checkout-view"

export const metadata: Metadata = {
  title: "Checkout — ontime.et",
  description:
    "Review your single-cafe tray, choose ASAP or scheduled pickup, and proceed to direct Telebirr or bank payment.",
}

export default function CheckoutPage() {
  return <CheckoutView />
}
