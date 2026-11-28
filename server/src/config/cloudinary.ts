import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  filename: string,
): Promise<{ url: string; publicId: string }> {
  if (!isConfigured) {
    // Graceful dev fallback: encode small assets as data URI when Cloudinary credentials are not set
    const base64 = buffer.toString('base64');
    return {
      url: `data:application/octet-stream;base64,${base64}`,
      publicId: `local/${folder}/${Date.now()}-${filename}`,
    };
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `campusflow/${folder}`, resource_type: 'auto', public_id: filename },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Cloudinary upload failed'));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

export { cloudinary };
