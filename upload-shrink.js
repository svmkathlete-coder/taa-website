/*
 * Keeps uploads small so TAA's storage does not fill up as thousands of members register.
 *  - Photos and scans are shrunk in the browser before upload: longest side at most 1600 px, JPEG,
 *    quality lowered step by step until the file is under 450 KB. Documents stay readable at this size.
 *  - PDFs cannot be shrunk in the browser, so a PDF must already be under 1 MB.
 * Storage rules on the server refuse anything over 1 MB in members' folders, so this is the only way in.
 */
export const MAX_BYTES = 1024 * 1024;          // what the server accepts
const TARGET = 450 * 1024;                     // what we aim for
const MAX_SIDE = 1600;

export class UploadTooBig extends Error {}

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* fall back below */ }
  }
  return await new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('cannot read image')); };
    img.src = url;
  });
}

/** Returns a File ready to upload (shrunk if it is a photo), or throws UploadTooBig with a message to show. */
export async function shrinkForUpload(file, label = 'file') {
  if (!file) return file;
  if (file.type === 'application/pdf') {
    if (file.size >= MAX_BYTES) throw new UploadTooBig(`Your ${label} PDF is ${(file.size / 1048576).toFixed(1)} MB. A PDF must be under 1 MB. Take a clear photo of the document instead: the website shrinks photos for you.`);
    return file;
  }
  if (!/^image\//.test(file.type)) throw new UploadTooBig(`Your ${label} must be a photo (JPG or PNG) or a PDF.`);
  if (file.size <= TARGET && /^image\/(jpeg|webp)$/.test(file.type)) return file;      // already small (an odd label such as image/jpg is re-saved as a proper JPEG)
  let img;
  try { img = await decode(file); }
  catch (e) {
    if (file.size < MAX_BYTES && /^image\/(jpeg|png|webp)$/.test(file.type)) return file;   // storage accepts only JPEG, PNG, WebP or PDF
    throw new UploadTooBig(`Your ${label} photo could not be read on this phone. Please take a screenshot of it, or save it as JPG, and choose it again.`);
  }
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
  let scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  let blob = null;
  for (let pass = 0; pass < 3 && !(blob && blob.size <= TARGET); pass++) {
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);   // transparent PNGs get a white page
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.72, 0.62, 0.52]) {
      blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', q));
      if (blob && blob.size <= TARGET) break;
    }
    scale *= 0.8;
  }
  if (img.close) img.close();
  if (!blob || blob.size >= MAX_BYTES) throw new UploadTooBig(`Your ${label} photo could not be made small enough. Please take a closer, simpler photo of just the document.`);
  const name = (file.name || label).replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() });
}
