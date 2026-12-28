import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const UPLOADS_BUCKET = 'uploads';

const globalForS3 = globalThis;

export function getS3Client() {
  if (!globalForS3.__promaconS3Client) {
    globalForS3.__promaconS3Client = new S3Client({
      forcePathStyle: true, // required by Neon Object Storage
      region: process.env.AWS_REGION,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
    });
  }
  return globalForS3.__promaconS3Client;
}

export async function uploadObject(key, body, contentType = 'application/octet-stream') {
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  const url = await presignObjectUrl(key);
  return { bucket: UPLOADS_BUCKET, key, contentType, url };
}

export async function listObjects(prefix = '') {
  const s3 = getS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: UPLOADS_BUCKET,
      Prefix: prefix || undefined,
    })
  );
  return (res.Contents || []).map((obj) => ({
    key: obj.Key,
    size: obj.Size,
    lastModified: obj.LastModified,
    etag: obj.ETag,
  }));
}

export async function presignObjectUrl(key, expiresIn = 3600) {
  const s3 = getS3Client();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key }),
    { expiresIn }
  );
}

export async function getObjectBytes(key) {
  const s3 = getS3Client();
  const res = await s3.send(
    new GetObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key })
  );
  const bytes = await res.Body?.transformToByteArray();
  return {
    bytes: bytes ? Buffer.from(bytes) : Buffer.alloc(0),
    contentType: res.ContentType || 'application/octet-stream',
  };
}

export async function deleteObject(key) {
  const s3 = getS3Client();
  await s3.send(
    new DeleteObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key })
  );
  return { deleted: true, key };
}
