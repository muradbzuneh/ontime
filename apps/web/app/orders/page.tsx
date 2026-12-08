import type { Metadata } from "next"
import { OrdersListView } from "@/components/orders-list-view"
import { RequireCustomerAuth } from "@/components/require-customer-auth"

export const metadata: Metadata = {
  title: "My Orders — ontime.et",
  description:
    "Track active campus cafe orders, view pickup QR codes, and review past meals.",
}

export default function OrdersPage() {
  return (
    <RequireCustomerAuth activeNav="orders">
      <OrdersListView />
    </RequireCustomerAuth>
  )
}
