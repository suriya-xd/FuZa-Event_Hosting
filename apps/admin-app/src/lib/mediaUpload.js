import { supabase } from './supabase';

// Match photos go to the public `event-media` Storage bucket as files; the database only ever
// stores their links. (Photos saved inline as base64 were re-downloaded with every gallery
// request and exhausted the Supabase egress quota.)
//
// Each photo is uploaded twice: a full copy for the lightbox and a small thumbnail that the
// galleries show in their grids. Both get a unique name and a one-year cache, so a browser
// downloads each file at most once.
export const MEDIA_BUCKET = 'event-media';
const FULL = { maxSide: 1600, quality: 0.8 };
const THUMB = { maxSide: 480, quality: 0.7 };
const CACHE_SECONDS = '31536000';

async function loadImage(file) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (_) { /* fall back to <img> below */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new window.Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// Scales so the longest side is at most maxSide, then encodes as WebP, or JPEG where the
// browser can't write WebP (it silently returns a PNG instead).
async function encode(img, { maxSide, quality }, type) {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas, type, quality);
}

// Resizes a picked file into the two copies we upload. Throws if the file isn't a readable image.
export async function prepareImage(file) {
  const img = await loadImage(file);
  let full = await encode(img, FULL, 'image/webp');
  let type = 'image/webp';
  if (!full || full.type !== 'image/webp') {
    type = 'image/jpeg';
    full = await encode(img, FULL, type);
  }
  const thumb = await encode(img, THUMB, type);
  img.close?.();
  if (!full || !thumb) throw new Error('Could not process this image');
  return { full, thumb, ext: type === 'image/webp' ? 'webp' : 'jpg', previewUrl: URL.createObjectURL(thumb) };
}

const thumbPathFor = (path) => path.replace(/\.(webp|jpg)$/, '_thumb.$1');

// Uploads both copies under <fixture id | general>/ and returns the full copy's path, which is
// all the API needs: it builds the public links itself.
export async function uploadPrepared(prepared, eventId) {
  const folder = eventId || 'general';
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const path = `${folder}/${name}.${prepared.ext}`;
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  const options = { contentType: prepared.full.type, cacheControl: CACHE_SECONDS, upsert: false };

  const { error } = await bucket.upload(path, prepared.full, options);
  if (error) throw error;
  const { error: thumbError } = await bucket.upload(thumbPathFor(path), prepared.thumb, options);
  if (thumbError) {
    await removeUploaded(path);
    throw thumbError;
  }
  return path;
}

// Best effort: removes an uploaded photo and its thumbnail (used when saving the row fails).
export async function removeUploaded(path) {
  try {
    await supabase.storage.from(MEDIA_BUCKET).remove([path, thumbPathFor(path)]);
  } catch (_) {}
}

export const formatKb = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
