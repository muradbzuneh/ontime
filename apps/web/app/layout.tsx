import type { Metadata } from "next"
import { Geist_Mono, Raleway, Roboto } from "next/font/google"

import "@workspace/ui/globals.css"
import { StorefrontProvider } from "@/components/storefront-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@workspace/ui/lib/utils"

export const metadata: Metadata = {
  title: "ontime.et — Campus Food Pre-Ordering & Pickup",
  description:
    "Skip the physical line at university cafes. Compare dishes, pay directly, and pick up on time.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
}

const ralewayHeading = Raleway({
  subsets: ["latin"],
  variable: "--font-heading",
})

const roboto = Roboto({
  subsets: ["latin"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        roboto.variable,
        ralewayHeading.variable
      )}
    >
      <body>
        <ThemeProvider>
          <StorefrontProvider>{children}</StorefrontProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
