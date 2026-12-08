import * as React from "react"
import type { Metadata } from "next"
import { CafeMenuEditor } from "@/components/cafe-menu-editor"

export const metadata: Metadata = {
  title: "Create menu item — Mekdes Cafe | ontime.et",
}

export default function CafeMenuEditorPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container-page py-20 text-center text-sm text-muted-foreground">
          Loading menu editor…
        </div>
      }
    >
      <CafeMenuEditor />
    </React.Suspense>
  )
}
