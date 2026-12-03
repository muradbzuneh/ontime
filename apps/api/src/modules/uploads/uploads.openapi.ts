import "../../docs/extend-zod.js";
import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  presignUploadRequestSchema,
  presignUploadResponseSchema,
  privateUrlQuerySchema,
  privateUrlResponseSchema,
} from "@workspace/shared";

export function registerUploadsOpenApi(
  registry: OpenAPIRegistry,
  errorResponseRef: z.ZodTypeAny,
): void {
  const PresignSuccessResponseSchema = registry.register(
    "PresignUploadSuccessResponse",
    z.object({
      success: z.literal(true),
      data: presignUploadResponseSchema,
    }),
  );

  const PrivateUrlSuccessResponseSchema = registry.register(
    "PrivateUrlSuccessResponse",
    z.object({
      success: z.literal(true),
      data: privateUrlResponseSchema,
    }),
  );

  const authSecurity: Array<Record<string, string[]>> = [
    { cookieAuth: [] },
    { bearerAuth: [] },
  ];

  const PresignUploadRequestRef = registry.register(
    "PresignUploadRequest",
    presignUploadRequestSchema,
  );

  registry.registerPath({
    method: "post",
    path: "/api/v1/uploads/presign",
    tags: ["Uploads"],
    summary: "Generate S3 presigned PUT URL",
    description:
      "Generates a 5-minute S3/MinIO presigned PUT URL and canonical S3 object key. Only the `objectKey` is stored in PostgreSQL; full URLs are never persisted.",
    security: authSecurity,
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: PresignUploadRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Presigned PUT URL generated successfully.",
        content: {
          "application/json": { schema: PresignSuccessResponseSchema },
        },
      },
      400: {
        description: "Validation error or missing required entityId.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      401: {
        description: "Authentication required.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      403: {
        description: "Role or entity ownership forbidden.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      404: {
        description: "Referenced order or settlement not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      429: {
        description: "Upload presign rate limit exceeded.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/uploads/private-url",
    tags: ["Uploads"],
    summary: "Generate S3 presigned GET URL for private proof",
    description:
      "Returns a short-lived presigned GET URL for an authorized `private/payment-proofs/...` or `private/settlement-proofs/...` S3 object key.",
    security: authSecurity,
    request: {
      query: privateUrlQuerySchema,
    },
    responses: {
      200: {
        description: "Presigned GET URL generated successfully.",
        content: {
          "application/json": { schema: PrivateUrlSuccessResponseSchema },
        },
      },
      400: {
        description: "Invalid private S3 object key.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      401: {
        description: "Authentication required.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      403: {
        description: "Not authorized to view this private object.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      404: {
        description: "Target order or settlement not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });
}
