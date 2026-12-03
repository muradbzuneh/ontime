import { z } from "zod";
import {
  COMMISSION_MODES,
  ORDER_STATUSES,
  PICKUP_MODES,
  SETTLEMENT_STATUSES,
  UPLOAD_PURPOSES,
  USER_ROLES,
  USER_TYPES,
} from "../constants.js";
import { isSafeS3Key } from "../domain.js";

export const uuidSchema = z.string().uuid();

export const hhmmTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm (24h) format.");

export const eatDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.");

export const ethiopianPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+251|0)(9|7)\d{8}$/,
    "Phone number must be a valid Ethiopian mobile number (+2519..., +2517..., 09..., or 07...).",
  );

export const s3ObjectKeySchema = z
  .string()
  .trim()
  .min(1, "Object key cannot be empty.")
  .max(512, "Object key is too long.")
  .refine(isSafeS3Key, {
    message:
      "Must be a relative S3 object key (not a full URL or path traversal).",
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const userRoleSchema = z.enum(USER_ROLES);
export const userTypeSchema = z.enum(USER_TYPES);
export const commissionModeSchema = z.enum(COMMISSION_MODES);
export const pickupModeSchema = z.enum(PICKUP_MODES);
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export const settlementStatusSchema = z.enum(SETTLEMENT_STATUSES);
export const uploadPurposeSchema = z.enum(UPLOAD_PURPOSES);
