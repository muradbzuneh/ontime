import { z } from "zod";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES } from "../constants.js";
import { s3ObjectKeySchema, uploadPurposeSchema, uuidSchema } from "./common.js";

export const allowedUploadMimeTypeSchema = z.enum(ALLOWED_UPLOAD_MIME_TYPES);

export const presignUploadRequestSchema = z.object({
  purpose: uploadPurposeSchema,
  contentType: allowedUploadMimeTypeSchema,
  sizeBytes: z
    .number()
    .int()
    .min(1, "File cannot be empty.")
    .max(
      MAX_UPLOAD_SIZE_BYTES,
      `File size must not exceed ${MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)} MB.`,
    ),
  entityId: uuidSchema.optional(),
});

export type PresignUploadRequest = z.infer<typeof presignUploadRequestSchema>;

export const presignUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  objectKey: s3ObjectKeySchema,
  publicUrl: z.string().url().nullable(),
  expiresInSeconds: z.number().int().positive(),
});

export type PresignUploadResponse = z.infer<typeof presignUploadResponseSchema>;

export const privateUrlQuerySchema = z.object({
  key: s3ObjectKeySchema,
});

export type PrivateUrlQuery = z.infer<typeof privateUrlQuerySchema>;

export const privateUrlResponseSchema = z.object({
  url: z.string().url(),
  objectKey: s3ObjectKeySchema,
  expiresInSeconds: z.number().int().positive(),
});

export type PrivateUrlResponse = z.infer<typeof privateUrlResponseSchema>;
