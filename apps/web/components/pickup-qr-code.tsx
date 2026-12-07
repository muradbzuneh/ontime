"use client"

import * as React from "react"
import { generateQrMatrix } from "@/lib/qr-code"

export interface PickupQrCodeProps {
  value: string
  size?: number
  className?: string
}

/**
 * Renders a crisp, scannable ISO/IEC 18004 QR code SVG with a 4-module quiet zone.
 */
export function PickupQrCode({
  value,
  size = 192,
  className,
}: PickupQrCodeProps) {
  const matrix = React.useMemo(() => generateQrMatrix(value), [value])
  const count = matrix.length
  const quiet = 4
  const total = count + quiet * 2

  const paths = React.useMemo(() => {
    const rects: string[] = []
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (matrix[r]?.[c]) {
          rects.push(`M${c + quiet},${r + quiet}h1v1h-1z`)
        }
      }
    }
    return rects.join("")
  }, [matrix, count])

  return (
    <svg
      role="img"
      aria-label={`Pickup QR code for ${value}`}
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={total} height={total} rx="2" fill="#FFFFFF" />
      <path d={paths} fill="#181412" />
    </svg>
  )
}
