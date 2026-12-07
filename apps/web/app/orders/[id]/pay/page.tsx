import type { Metadata } from "next"
import { OrderPaymentView } from "@/components/order-payment-view"
import { RequireCustomerAuth } from "@/components/require-customer-auth"

export const metadata: Metadata = {
  title: "Pay Order — ontime.et",
  description:
    "Transfer directly to the cafe's Telebirr or bank account and submit your payment proof for verification.",
}

interface OrderPaymentPageProps {
  params: Promise<{ id: string }>
}

export default async function OrderPaymentPage({
  params,
}: OrderPaymentPageProps) {
  const { id } = await params
  return (
    <RequireCustomerAuth activeNav="orders">
      <OrderPaymentView orderId={id} />
    </RequireCustomerAuth>
  )
}
