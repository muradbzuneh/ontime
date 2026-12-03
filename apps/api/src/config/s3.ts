import {
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { PRESIGN_EXPIRY_SECONDS } from "@workspace/shared";
import { env } from "./env.js";

export const s3Client = new S3Client({
  region: env.S3_REGION,
  ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
});

export interface CreatePresignedPutUrlParams {
  objectKey: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds?: number;
}

export interface CreatePresignedGetUrlParams {
  objectKey: string;
  expiresInSeconds?: number;
}

export interface S3StorageService {
  createPresignedPutUrl: (
    params: CreatePresignedPutUrlParams,
  ) => Promise<string>;
  createPresignedGetUrl: (
    params: CreatePresignedGetUrlParams,
  ) => Promise<string>;
  resolvePublicAssetUrl: (objectKey: string | null | undefined) => string | null;
  checkConnection: () => Promise<boolean>;
}

/**
 * Resolves a stored S3 object key into a public asset URL without persisting any URL/host in the database.
 */
export function resolvePublicAssetUrl(
  objectKey: string | null | undefined,
): string | null {
  if (!objectKey) {
    return null;
  }
  const baseUrl = env.S3_PUBLIC_BASE_URL.replace(/\/+$/, "");
  const cleanKey = objectKey.replace(/^\/+/, "");
  return `${baseUrl}/${cleanKey}`;
}

/**
 * Creates a short-lived presigned PUT URL for direct browser-to-S3/MinIO uploads.
 */
export async function createPresignedPutUrl(
  params: CreatePresignedPutUrlParams,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: params.objectKey,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: params.expiresInSeconds ?? PRESIGN_EXPIRY_SECONDS,
  });
}

/**
 * Creates a short-lived presigned GET URL for authorized private S3 objects.
 */
export async function createPresignedGetUrl(
  params: CreatePresignedGetUrlParams,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: params.objectKey,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: params.expiresInSeconds ?? PRESIGN_EXPIRY_SECONDS,
  });
}

/**
 * Verifies bucket reachability via S3 HeadBucket.
 */
export async function checkS3Connection(): Promise<boolean> {
  await s3Client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
  return true;
}

export const defaultS3StorageService: S3StorageService = {
  createPresignedPutUrl,
  createPresignedGetUrl,
  resolvePublicAssetUrl,
  checkConnection: checkS3Connection,
};
