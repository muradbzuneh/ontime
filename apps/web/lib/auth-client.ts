import { createAuthClient } from "better-auth/react"
import {
  emailOTPClient,
  inferAdditionalFields,
} from "better-auth/client/plugins"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    emailOTPClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
        },
        cafeId: {
          type: "string",
          required: false,
        },
        onboardingCompleted: {
          type: "boolean",
          required: false,
        },
        isActive: {
          type: "boolean",
          required: false,
        },
      },
    }),
  ],
})

export type AuthClientSession = typeof authClient.$Infer.Session
export type AuthClientUser = typeof authClient.$Infer.Session.user
