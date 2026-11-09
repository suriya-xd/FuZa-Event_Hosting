/**
 * Utility functions for image format validation, loading, and canvas cropping.
 */

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
];

export const SUPPORTED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'];
export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates whether the selected file is a supported image format and within size limits.
 * Specifically rejects non-image files (PDFs, docs, text, SVGs, EXEs, etc.).
 * 
 * @param {File} file 
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  // Check file extension
  const fileName = file.name || '';
  const extMatch = fileName.match(/\.([^.]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : '';
  const isExtensionSupported = SUPPORTED_IMAGE_EXTENSIONS.includes(ext);

  // Check MIME type
  const mimeType = (file.type || '').toLowerCase();
  const isMimeSupported = SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType);

  // Explicitly reject SVGs and non-image mimes
  if (mimeType === 'image/svg+xml' || ext === 'svg') {
    return {
      valid: false,
      error: 'SVG vector files are not supported for profile photos. Please upload a JPG, PNG, WEBP, or AVIF image.'
    };
  }

  if (mimeType && !mimeType.startsWith('image/')) {
    return {
      valid: false,
      error: 'Selected file is not an image. Please upload a JPG, PNG, WEBP, or AVIF image file.'
    };
  }

  // Must match either supported extension or supported mime type
  if (!isExtensionSupported && !isMimeSupported) {
    return {
      valid: false,
      error: 'Unsupported image format. Allowed formats: JPG, PNG, WEBP, AVIF.'
    };
  }

  // Check size limit
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeInMB}MB) exceeds the 5MB limit. Please choose a smaller image.`
    };
  }

  return { valid: true, error: null };
}

/**
 * Checks whether an image source can be loaded into an HTMLImageElement without corruption.
 * 
 * @param {string} src 
 * @returns {Promise<{ valid: boolean, width?: number, height?: number, error?: string }>}
 */
export function checkImageCanLoad(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      resolve({
        valid: true,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height
      });
    };
    img.onerror = () => {
      resolve({
        valid: false,
        error: 'Unable to decode image. The file may be corrupt or not a valid image format.'
      });
    };
    img.src = src;
  });
}

/**
 * Creates an Image object from a source URL/DataURL
 */
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

/**
 * Crops an image based on pixel coordinates and rotation, outputting a small avatar Data URL.
 *
 * The Data URL is only a local preview: it is uploaded to Supabase Storage on save
 * (see api.uploadAvatar) and never stored in the database.
 *
 * @param {string} imageSrc Data URL or URL of the image
 * @param {{ x: number, y: number, width: number, height: number }} pixelCrop Crop dimensions
 * @param {number} rotation Rotation in degrees (e.g. 0, 90, 180, 270)
 * @returns {Promise<string>} Cropped 256x256 image as a WebP (or JPEG fallback) Data URL
 */
export async function getCroppedImg(imageSrc, pixelCrop, rotation = 0) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  const rotRad = (rotation * Math.PI) / 180;

  // Calculate bounding box if rotated
  const sin = Math.abs(Math.sin(rotRad));
  const cos = Math.abs(Math.cos(rotRad));
  const bBoxWidth = Math.floor(image.naturalWidth * cos + image.naturalHeight * sin);
  const bBoxHeight = Math.floor(image.naturalWidth * sin + image.naturalHeight * cos);

  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  // Translate canvas center to draw rotated image
  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.translate(-image.naturalWidth / 2, -image.naturalHeight / 2);
  ctx.drawImage(image, 0, 0);

  // Avatars show at up to ~110px, so 256px stays sharp on 2x screens at ~10-20 KB.
  const targetSize = 256;
  const croppedCanvas = document.createElement('canvas');
  croppedCanvas.width = targetSize;
  croppedCanvas.height = targetSize;
  const croppedCtx = croppedCanvas.getContext('2d');

  if (!croppedCtx) {
    throw new Error('Cropped canvas 2D context not available');
  }

  croppedCtx.imageSmoothingEnabled = true;
  croppedCtx.imageSmoothingQuality = 'high';

  croppedCtx.drawImage(
    canvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    targetSize,
    targetSize
  );

  // Browsers that can't encode WebP silently return PNG instead, which is much larger; use JPEG there.
  const webp = croppedCanvas.toDataURL('image/webp', 0.82);
  return webp.startsWith('data:image/webp') ? webp : croppedCanvas.toDataURL('image/jpeg', 0.85);
}
