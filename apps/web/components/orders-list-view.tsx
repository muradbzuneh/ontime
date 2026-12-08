"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { OrderStatus } from "@workspace/shared"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  Clock01Icon,
  QrCodeIcon,
  ReceiptDollarIcon,
  ShoppingBag01Icon,
  StarIcon,
  Store01Icon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { PriceTag } from "@workspace/ui/components/price-tag"
import { OrderStatusBadge } from "@workspace/ui/components/status-badge"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { formatEatDateTime, formatEatTime } from "@/lib/orders"

const ACTIVE_STATUSES = new Set<OrderStatus>([
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "CONFIRMED",
  "PREPARING",
  "ALMOST_READY",
  "READY",
])

type OrderTab = "all" | "active" | "past"

export function OrdersListView() {
  const router = useRouter()
  const { orders, ordersHydrated, reorderToTray, setCartOpen } = useStorefront()
  const [tab, setTab] = React.useState<OrderTab>("all")

  const filtered = React.useMemo(() => {
    if (tab === "active") {
      return orders.filter((o) => ACTIVE_STATUSES.has(o.status))
    }
    if (tab === "past") {
      return orders.filter((o) => !ACTIVE_STATUSES.has(o.status))
    }
    return orders
  }, [orders, tab])

  const activeCount = orders.filter((o) => ACTIVE_STATUSES.has(o.status)).length

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader activeNav="orders" />

      <main className="container-page flex-1 pt-6 pb-16">
        <div className="mb-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Orders</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Pickup &amp; receipt history</p>
            <h1 className="mt-1 text-3xl sm:text-4xl">Your campus orders</h1>
          </div>

          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as OrderTab)}
          >
            <TabsList variant="segmented">
              <TabsTrigger value="all">All ({orders.length})</TabsTrigger>
              <TabsTrigger value="active">Active ({activeCount})</TabsTrigger>
              <TabsTrigger value="past">
                Past ({orders.length - activeCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {!ordersHydrated ? (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            Loading your orders…
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="mx-auto max-w-xl p-8">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={ReceiptDollarIcon} />
                </EmptyMedia>
                <EmptyTitle>No orders in this view</EmptyTitle>
                <EmptyDescription>
                  Build a tray from any campus cafe to track live kitchen prep
                  and get your counter pickup QR code.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="brand" onClick={() => router.push("/foods")}>
                  <HugeiconsIcon icon={ShoppingBag01Icon} className="size-4" />
                  Browse campus foods
                </Button>
              </EmptyContent>
            </Empty>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((order) => {
              const isUnpaid =
                order.status === "AWAITING_PAYMENT" ||
                order.status === "REJECTED"
              const isActive = ACTIVE_STATUSES.has(order.status)
              const primaryHref = isUnpaid
                ? `/orders/${order.id}/pay`
                : `/orders/${order.id}`
              const firstItem = order.items[0]

              return (
                <Card
                  key={order.id}
                  variant="interactive"
                  className="justify-between gap-4 p-5 sm:p-6"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-foreground">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          · {formatEatDateTime(order.createdAt)}
                        </span>
                      </div>
                      <OrderStatusBadge status={order.status} size="sm" />
                    </div>

                    <div className="flex items-center gap-3.5">
                      {firstItem && (
                        <FoodImage
                          src={firstItem.imageUrl}
                          alt={firstItem.title}
                          seed={firstItem.menuItemId}
                          categorySlug={firstItem.categorySlug}
                          showIcon={false}
                          className="size-16 shrink-0 rounded-2xl"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <HugeiconsIcon
                            icon={Store01Icon}
                            className="size-3.5"
                          />
                          {order.cafeName}
                        </p>
                        <h2 className="mt-0.5 line-clamp-1 text-base font-semibold">
                          {order.items
                            .map((i) => `${i.quantity}× ${i.title}`)
                            .join(", ")}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" size="sm">
                            <HugeiconsIcon
                              icon={Clock01Icon}
                              className="size-3"
                            />
                            {order.pickupMode === "SCHEDULED" &&
                            order.scheduledTimeLabel
                              ? order.scheduledTimeLabel
                              : `ASAP · Ready ${formatEatTime(order.estimatedReadyAt)}`}
                          </Badge>
                          {order.paymentProof?.verifiedAt && (
                            <Badge variant="success" size="sm">
                              Verified paid
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Total
                        </p>
                        <PriceTag
                          santim={order.totalSantim}
                          size="sm"
                          showDecimals
                        />
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Pickup code
                        </p>
                        <p className="font-mono text-sm font-bold tracking-wide text-foreground">
                          {order.pickupCode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {order.status === "COMPLETED" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            reorderToTray(order)
                            setCartOpen(true)
                          }}
                        >
                          Reorder
                        </Button>
                      )}
                      <Button
                        variant={isActive ? "brand" : "ink"}
                        size="sm"
                        onClick={() => router.push(primaryHref)}
                      >
                        {isUnpaid ? (
                          "Complete payment"
                        ) : order.status === "COMPLETED" &&
                          order.reviews.length < order.items.length ? (
                          <>
                            <HugeiconsIcon
                              icon={StarIcon}
                              className="size-3.5"
                            />
                            Rate meal
                          </>
                        ) : (
                          <>
                            <HugeiconsIcon
                              icon={QrCodeIcon}
                              className="size-3.5"
                            />
                            {isActive ? "Track & QR" : "View receipt"}
                          </>
                        )}
                        <HugeiconsIcon
                          icon={ArrowRight01Icon}
                          className="size-3.5"
                        />
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
