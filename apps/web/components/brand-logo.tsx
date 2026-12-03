import Image from "next/image"
import Link from "next/link"
import { cn } from "@workspace/ui/lib/utils"

export interface BrandLogoProps {
  className?: string
  light?: boolean
  pill?: boolean
  size?: "sm" | "md" | "lg"
}

export function BrandLogo({
  className,
  light = false,
  pill = false,
  size = "md",
}: BrandLogoProps) {
  const imageSizes = {
    sm: "size-8",
    md: "size-10",
    lg: "size-12",
  }

  const wordmarkSizes = {
    sm: "text-[17px]",
    md: "text-[19px]",
    lg: "text-[22px]",
  }

  return (
    <Link
      href="/"
      aria-label="ontime.et home"
      className={cn(
        "inline-flex items-center gap-2 transition",
        pill &&
          "rounded-full bg-card py-1 pr-4 pl-2 shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04] hover:shadow-[var(--shadow-lift)] dark:ring-white/[0.08]",
        className
      )}
    >
      <Image
        src="/logo.png"
        alt="ontime.et logo"
        width={48}
        height={48}
        priority
        className={cn("shrink-0 scale-110 object-contain", imageSizes[size])}
      />
      <span
        className={cn(
          "font-heading font-bold tracking-[-0.04em]",
          wordmarkSizes[size],
          light ? "text-white" : "text-foreground"
        )}
      >
        ontime<span className="text-primary">.et</span>
      </span>
    </Link>
  )
}
