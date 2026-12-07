import type { Metadata } from "next"
import { OrderTrackerView } from "@/components/order-tracker-view"
import { RequireCustomerAuth } from "@/components/require-customer-auth"

export const metadata: Metadata = {
  title: "Track Order — ontime.et",
  description:
    "Live payment verification, kitchen queue ETA countdown, and pickup QR code.",
}

interface OrderTrackerPageProps {
  params: Promise<{ id: string }>
}

export default async function OrderTrackerPage({
  params,
}: OrderTrackerPageProps) {
  const { id } = await params
  return (
    <RequireCustomerAuth activeNav="orders">
      <OrderTrackerView orderId={id} />
    </RequireCustomerAuth>
  )
}
