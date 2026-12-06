const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 512 * 1024; // 512 KB (matches Supabase bucket limit)
const TARGET_MAX_DIMENSION = 1200;

export interface CompressedImageResult {
  file: File;
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `${file.name}: Only JPEG, PNG, and WebP images are allowed.`;
  }
  if (file.size > 15 * 1024 * 1024) {
    return `${file.name}: Image is too large (max 15 MB before compression).`;
  }
  return null;
}

/**
 * Resizes and compresses an image on the client using an offscreen Canvas
 * so book photos fit well within Supabase's 1 GB free storage tier.
 */
export async function compressBookPhoto(file: File): Promise<CompressedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    TARGET_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
  );
  const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  // Try WebP first, fall back to JPEG, stepping down quality until under 260 KB (or hard cap 512 KB)
  const outputMime = 'image/webp';
  let quality = 0.82;
  let blob: Blob | null = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, quality),
    );
    if (blob && blob.size <= 260 * 1024) break;
    quality -= 0.14;
  }

  if (!blob || blob.type !== outputMime) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.78),
    );
  }

  if (!blob) {
    throw new Error(`Could not compress ${file.name}.`);
  }

  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `${file.name} is still ${(blob.size / 1024).toFixed(0)} KB after compression (max 512 KB). Try a closer crop.`,
    );
  }

  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const compressedFile = new File([blob], `${baseName || 'book'}.${ext}`, {
    type: blob.type,
    lastModified: Date.now(),
  });

  return {
    file: compressedFile,
    previewUrl: URL.createObjectURL(compressedFile),
    originalBytes: file.size,
    compressedBytes: compressedFile.size,
  };
}
