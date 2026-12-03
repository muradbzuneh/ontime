import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { AuthSession, AuthUser } from "../config/auth.js";
import { createPresignedGetUrl, createPresignedPutUrl, resolvePublicAssetUrl } from "../config/s3.js";
import { createRequireAuth } from "../middleware/auth.js";
import { createErrorHandler } from "../middleware/error-handler.js";
import { createUploadsRouter } from "../modules/uploads/uploads.routes.js";
import {
  createUploadsService,
  type UploadsRepository,
} from "../modules/uploads/uploads.service.js";

const CAFE_A_ID = "11111111-1111-4111-8111-111111111111";
const CAFE_B_ID = "22222222-2222-4222-8222-222222222222";
const ORDER_A_ID = "33333333-3333-4333-8333-333333333333";
const SETTLEMENT_A_ID = "44444444-4444-4444-8444-444444444444";

function makeSession(overrides: Partial<AuthUser>): AuthSession {
  const now = new Date();
  return {
    session: {
      id: "ses_1",
      token: "tok_1",
      userId: overrides.id ?? "usr_1",
      expiresAt: new Date(now.getTime() + 60_000),
      createdAt: now,
      updatedAt: now,
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    },
    user: {
      id: "usr_1",
      name: "Test User",
      email: "test@aastu.edu.et",
      emailVerified: true,
      image: null,
      role: "CAFE_ADMIN",
      cafeId: CAFE_A_ID,
      onboardingCompleted: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    },
  };
}

function buildUploadsTestApp(session: AuthSession | null) {
  const repo: UploadsRepository = {
    async findOrderOwnership(orderId) {
      if (orderId === ORDER_A_ID) {
        return { id: ORDER_A_ID, customerId: "cust_1", cafeId: CAFE_A_ID };
      }
      return null;
    },
    async findSettlementOwnership(settlementId) {
      if (settlementId === SETTLEMENT_A_ID) {
        return { id: SETTLEMENT_A_ID, cafeId: CAFE_A_ID };
      }
      return null;
    },
  };

  const uploadsService = createUploadsService({
    repo,
    s3: {
      createPresignedPutUrl,
      createPresignedGetUrl,
      resolvePublicAssetUrl,
      checkConnection: async () => true,
    },
    idGenerator: () => "fixed-uuid-1234",
  });

  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/uploads",
    createUploadsRouter({
      requireAuthMiddleware: createRequireAuth(async () => session),
      uploadsService,
      rateLimiter: (_req, _res, next) => next(),
    }),
  );
  app.use(createErrorHandler({ isProduction: false }));
  return app;
}

describe("Uploads API (/api/v1/uploads)", () => {
  it("requires authentication", async () => {
    const app = buildUploadsTestApp(null);
    const res = await request(app).post("/api/v1/uploads/presign").send({
      purpose: "MENU_ITEM",
      contentType: "image/png",
      sizeBytes: 1024,
    });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("generates AWS SDK presigned PUT URLs and canonical keys for CAFE_ADMIN assets", async () => {
    const app = buildUploadsTestApp(
      makeSession({ role: "CAFE_ADMIN", cafeId: CAFE_A_ID }),
    );

    const logoRes = await request(app).post("/api/v1/uploads/presign").send({
      purpose: "CAFE_LOGO",
      contentType: "image/webp",
      sizeBytes: 250_000,
    });

    expect(logoRes.status).toBe(200);
    expect(logoRes.body.success).toBe(true);
    expect(logoRes.body.data.objectKey).toBe(
      `public/cafes/${CAFE_A_ID}/fixed-uuid-1234.webp`,
    );
    expect(logoRes.body.data.publicUrl).toBe(
      `http://localhost:9000/ontime-uploads/public/cafes/${CAFE_A_ID}/fixed-uuid-1234.webp`,
    );
    expect(logoRes.body.data.uploadUrl).toContain("X-Amz-Signature=");
    expect(logoRes.body.data.expiresInSeconds).toBe(300);

    const menuRes = await request(app).post("/api/v1/uploads/presign").send({
      purpose: "MENU_ITEM",
      contentType: "image/jpeg",
      sizeBytes: 512_000,
    });

    expect(menuRes.status).toBe(200);
    expect(menuRes.body.data.objectKey).toBe(
      `public/menu/${CAFE_A_ID}/fixed-uuid-1234.jpg`,
    );
  });

  it("blocks cross-cafe asset presign and customer menu uploads", async () => {
    const cafeAdminApp = buildUploadsTestApp(
      makeSession({ role: "CAFE_ADMIN", cafeId: CAFE_A_ID }),
    );
    const crossCafeRes = await request(cafeAdminApp)
      .post("/api/v1/uploads/presign")
      .send({
        purpose: "MENU_ITEM",
        contentType: "image/png",
        sizeBytes: 1024,
        entityId: CAFE_B_ID,
      });
    expect(crossCafeRes.status).toBe(403);
    expect(crossCafeRes.body.error.code).toBe("FORBIDDEN");

    const customerApp = buildUploadsTestApp(
      makeSession({ id: "cust_1", role: "CUSTOMER", cafeId: null }),
    );
    const customerMenuRes = await request(customerApp)
      .post("/api/v1/uploads/presign")
      .send({
        purpose: "MENU_ITEM",
        contentType: "image/png",
        sizeBytes: 1024,
      });
    expect(customerMenuRes.status).toBe(403);
  });

  it("generates private presigned PUT and GET URLs for authorized settlement & payment proofs", async () => {
    const cafeAdminApp = buildUploadsTestApp(
      makeSession({ role: "CAFE_ADMIN", cafeId: CAFE_A_ID }),
    );

    const settlementPresignRes = await request(cafeAdminApp)
      .post("/api/v1/uploads/presign")
      .send({
        purpose: "SETTLEMENT_PROOF",
        contentType: "image/png",
        sizeBytes: 100_000,
        entityId: SETTLEMENT_A_ID,
      });

    expect(settlementPresignRes.status).toBe(200);
    expect(settlementPresignRes.body.data.objectKey).toBe(
      `private/settlement-proofs/${SETTLEMENT_A_ID}/fixed-uuid-1234.png`,
    );
    expect(settlementPresignRes.body.data.publicUrl).toBeNull();

    const privateGetRes = await request(cafeAdminApp)
      .get("/api/v1/uploads/private-url")
      .query({ key: `private/payment-proofs/${ORDER_A_ID}/proof.jpg` });

    expect(privateGetRes.status).toBe(200);
    expect(privateGetRes.body.data.objectKey).toBe(
      `private/payment-proofs/${ORDER_A_ID}/proof.jpg`,
    );
    expect(privateGetRes.body.data.url).toContain("X-Amz-Signature=");

    const cafeBApp = buildUploadsTestApp(
      makeSession({ role: "CAFE_ADMIN", cafeId: CAFE_B_ID }),
    );
    const forbiddenGetRes = await request(cafeBApp)
      .get("/api/v1/uploads/private-url")
      .query({ key: `private/payment-proofs/${ORDER_A_ID}/proof.jpg` });

    expect(forbiddenGetRes.status).toBe(403);
  });

  it("rejects oversized uploads, invalid MIME types, and public keys on /private-url", async () => {
    const app = buildUploadsTestApp(
      makeSession({ role: "CAFE_ADMIN", cafeId: CAFE_A_ID }),
    );

    const tooBigRes = await request(app).post("/api/v1/uploads/presign").send({
      purpose: "MENU_ITEM",
      contentType: "image/png",
      sizeBytes: 6 * 1024 * 1024,
    });
    expect(tooBigRes.status).toBe(400);
    expect(tooBigRes.body.error.code).toBe("VALIDATION_ERROR");

    const badMimeRes = await request(app).post("/api/v1/uploads/presign").send({
      purpose: "MENU_ITEM",
      contentType: "image/gif",
      sizeBytes: 1024,
    });
    expect(badMimeRes.status).toBe(400);

    const publicKeyRes = await request(app)
      .get("/api/v1/uploads/private-url")
      .query({ key: `public/cafes/${CAFE_A_ID}/logo.png` });
    expect(publicKeyRes.status).toBe(400);
  });
});
