import * as React from "react"
import { cn } from "cn"
import { Badge } from "@workspace/ui/components/badge"

export type OrderStatus =
  | "AWAITING_PAYMENT"
  | "PAYMENT_SUBMITTED"
  | "CONFIRMED"
  | "PREPARING"
  | "ALMOST_READY"
  | "READY"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"

const ORDER_STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string
    variant:
      | "warning"
      | "info"
      | "brand"
      | "success"
      | "secondary"
      | "destructive"
    pulse?: boolean
  }
> = {
  AWAITING_PAYMENT: { label: "Awaiting payment", variant: "warning" },
  PAYMENT_SUBMITTED: { label: "Payment submitted", variant: "info" },
  CONFIRMED: { label: "Confirmed", variant: "brand" },
  PREPARING: { label: "Preparing", variant: "info" },
  ALMOST_READY: { label: "Almost ready", variant: "brand", pulse: true },
  READY: { label: "Ready for pickup", variant: "success" },
  COMPLETED: { label: "Picked up", variant: "secondary" },
  REJECTED: { label: "Payment rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
}

export interface OrderStatusBadgeProps {
  status: OrderStatus
  className?: string
  size?: "sm" | "default" | "lg"
}

/** Semantic status pill aligned with the ontime.et order lifecycle. */
export function OrderStatusBadge({
  status,
  className,
  size = "default",
}: OrderStatusBadgeProps) {
  const config = ORDER_STATUS_CONFIG[status]

  return (
    <Badge
      variant={config.variant}
      size={size}
      className={cn("gap-1.5", className)}
    >
      <span className="relative flex size-1.5">
        {config.pulse && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-75" />
        )}
        <span className="relative inline-flex size-1.5 rounded-full bg-current" />
      </span>
      {config.label}
    </Badge>
  )
}
