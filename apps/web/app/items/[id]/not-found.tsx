import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon, Dish01Icon } from "@hugeicons/core-free-icons"
import { buttonVariants } from "@workspace/ui/components/button"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export default function ItemNotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader activeNav="foods" />

      <main className="container-page flex flex-1 items-center justify-center py-20">
        <div className="surface-card max-w-lg p-8 text-center sm:p-10">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">
            <HugeiconsIcon icon={Dish01Icon} className="size-7" />
          </span>
          <p className="eyebrow mt-5">404 · Off the menu</p>
          <h1 className="mt-1 text-3xl">This dish is not available</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            It may have sold out or been removed by the cafe. Browse the full
            campus menu to find something else you will like.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/foods"
              className={buttonVariants({ variant: "brand" })}
            >
              Browse foods
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
              Back home
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
