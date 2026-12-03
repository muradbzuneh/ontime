import { randomUUID } from "node:crypto";
import {
  buildS3ObjectKey,
  isPublicUploadPurpose,
  PRESIGN_EXPIRY_SECONDS,
  uuidSchema,
  type PresignUploadRequest,
  type PresignUploadResponse,
  type PrivateUrlResponse,
} from "@workspace/shared";
import { eq } from "@workspace/db";
import { db, schema } from "../../config/db.js";
import type { AuthUser } from "../../config/auth.js";
import {
  defaultS3StorageService,
  type S3StorageService,
} from "../../config/s3.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../errors/app-error.js";

export interface UploadsRepository {
  findOrderOwnership: (
    orderId: string,
  ) => Promise<{ id: string; customerId: string; cafeId: string } | null>;
  findSettlementOwnership: (
    settlementId: string,
  ) => Promise<{ id: string; cafeId: string } | null>;
}

export const defaultUploadsRepository: UploadsRepository = {
  async findOrderOwnership(orderId) {
    const [row] = await db
      .select({
        id: schema.orders.id,
        customerId: schema.orders.customerId,
        cafeId: schema.orders.cafeId,
      })
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId))
      .limit(1);

    return row ?? null;
  },

  async findSettlementOwnership(settlementId) {
    const [row] = await db
      .select({
        id: schema.dailySettlements.id,
        cafeId: schema.dailySettlements.cafeId,
      })
      .from(schema.dailySettlements)
      .where(eq(schema.dailySettlements.id, settlementId))
      .limit(1);

    return row ?? null;
  },
};

export interface UploadsService {
  presignUpload: (
    user: AuthUser,
    input: PresignUploadRequest,
  ) => Promise<PresignUploadResponse>;
  getPrivateAssetUrl: (
    user: AuthUser,
    key: string,
  ) => Promise<PrivateUrlResponse>;
}

export function createUploadsService(deps?: {
  repo?: UploadsRepository;
  s3?: S3StorageService;
  idGenerator?: () => string;
}): UploadsService {
  const repo = deps?.repo ?? defaultUploadsRepository;
  const s3 = deps?.s3 ?? defaultS3StorageService;
  const idGenerator = deps?.idGenerator ?? randomUUID;

  async function resolveAuthorizedEntityId(
    user: AuthUser,
    input: PresignUploadRequest,
  ): Promise<string> {
    switch (input.purpose) {
      case "CAFE_LOGO":
      case "CAFE_COVER":
      case "MENU_ITEM": {
        if (user.role === "CAFE_ADMIN") {
          if (!user.cafeId) {
            throw new ForbiddenError(
              "Cafe admin access with assigned cafe is required.",
            );
          }
          if (input.entityId && input.entityId !== user.cafeId) {
            throw new ForbiddenError(
              "You can only upload assets for your assigned cafe.",
            );
          }
          return user.cafeId;
        }

        if (user.role === "SUPER_ADMIN") {
          if (!input.entityId) {
            throw new BadRequestError(
              "entityId (cafeId) is required for super admin cafe asset uploads.",
            );
          }
          return input.entityId;
        }

        throw new ForbiddenError(
          "Only cafe admins can upload cafe or menu assets.",
        );
      }

      case "PAYMENT_PROOF": {
        if (!input.entityId) {
          throw new BadRequestError(
            "entityId (orderId) is required for payment proof uploads.",
          );
        }

        const order = await repo.findOrderOwnership(input.entityId);
        if (!order) {
          throw new NotFoundError("Order not found.");
        }

        if (user.role === "CUSTOMER") {
          if (order.customerId !== user.id) {
            throw new ForbiddenError(
              "You can only upload payment proofs for your own orders.",
            );
          }
          return order.id;
        }

        if (user.role === "SUPER_ADMIN") {
          return order.id;
        }

        throw new ForbiddenError(
          "Only the ordering customer can upload payment proof.",
        );
      }

      case "SETTLEMENT_PROOF": {
        if (!input.entityId) {
          throw new BadRequestError(
            "entityId (settlementId) is required for settlement proof uploads.",
          );
        }

        const settlement = await repo.findSettlementOwnership(input.entityId);
        if (!settlement) {
          throw new NotFoundError("Settlement record not found.");
        }

        if (user.role === "CAFE_ADMIN") {
          if (!user.cafeId || settlement.cafeId !== user.cafeId) {
            throw new ForbiddenError(
              "You can only upload settlement proofs for your assigned cafe.",
            );
          }
          return settlement.id;
        }

        if (user.role === "SUPER_ADMIN") {
          return settlement.id;
        }

        throw new ForbiddenError(
          "Only cafe admins can upload settlement proofs.",
        );
      }
    }
  }

  return {
    async presignUpload(user, input) {
      const entityId = await resolveAuthorizedEntityId(user, input);
      const objectKey = buildS3ObjectKey({
        purpose: input.purpose,
        entityId,
        contentType: input.contentType,
        objectId: idGenerator(),
      });

      const uploadUrl = await s3.createPresignedPutUrl({
        objectKey,
        contentType: input.contentType,
        contentLength: input.sizeBytes,
        expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      });

      return {
        uploadUrl,
        objectKey,
        publicUrl: isPublicUploadPurpose(input.purpose)
          ? s3.resolvePublicAssetUrl(objectKey)
          : null,
        expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      };
    },

    async getPrivateAssetUrl(user, key) {
      const segments = key.split("/");
      const rootPrefix = segments[0];
      const folder = segments[1];
      const entityId = segments[2];

      if (rootPrefix !== "private" || !entityId || segments.length < 4) {
        throw new BadRequestError(
          "Private URL can only be requested for authorized private proof keys.",
        );
      }

      const parsedEntityId = uuidSchema.safeParse(entityId);
      if (!parsedEntityId.success) {
        throw new BadRequestError("Invalid entity identifier in object key.");
      }

      if (folder === "payment-proofs") {
        const order = await repo.findOrderOwnership(parsedEntityId.data);
        if (!order) {
          throw new NotFoundError("Order not found for payment proof key.");
        }

        const authorized =
          user.role === "SUPER_ADMIN" ||
          (user.role === "CAFE_ADMIN" && user.cafeId === order.cafeId) ||
          (user.role === "CUSTOMER" && order.customerId === user.id);

        if (!authorized) {
          throw new ForbiddenError(
            "You do not have permission to access this payment proof.",
          );
        }
      } else if (folder === "settlement-proofs") {
        const settlement = await repo.findSettlementOwnership(
          parsedEntityId.data,
        );
        if (!settlement) {
          throw new NotFoundError(
            "Settlement not found for settlement proof key.",
          );
        }

        const authorized =
          user.role === "SUPER_ADMIN" ||
          (user.role === "CAFE_ADMIN" && user.cafeId === settlement.cafeId);

        if (!authorized) {
          throw new ForbiddenError(
            "You do not have permission to access this settlement proof.",
          );
        }
      } else {
        throw new BadRequestError(
          "Private URL can only be requested for payment-proofs or settlement-proofs keys.",
        );
      }

      const url = await s3.createPresignedGetUrl({
        objectKey: key,
        expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      });

      return {
        url,
        objectKey: key,
        expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      };
    },
  };
}

export const uploadsService = createUploadsService();
