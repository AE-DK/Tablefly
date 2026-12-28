// Runs in the browser: makes a venue's logo small enough before it is uploaded (decision 25).
// The server still checks the file, so this only exists to save the venue from a rejection.
import { MAX_LOGO_BYTES } from "./logo";

// Shown at 48 px, so 512 px is sharp even on a high-density screen. Keeping the canvas
// this small also keeps us far away from the canvas limits on iPhones.
const MAX_SIDE = 512;
// The browser has to decode the original, so a huge file could run it out of memory
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export type ShrunkLogo = { ok: true; file: File } | { ok: false; error: string };

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  );
}

export async function shrinkLogo(file: unknown): Promise<ShrunkLogo> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Vælg en billedfil." };
  }
  if (file.size > MAX_SOURCE_BYTES) {
    return { ok: false, error: "Billedet må højst fylde 10 MB." };
  }

  let bitmap: ImageBitmap;
  try {
    // from-image turns a photo the right way up, as Safari otherwise may not
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return {
      ok: false,
      error: "Billedet kunne ikke læses. Brug en PNG-, JPEG- eller WebP-fil.",
    };
  }

  try {
    // Already small enough: upload the original untouched, so a good logo stays as it is
    const isSmall = Math.max(bitmap.width, bitmap.height) <= MAX_SIDE;
    if (isSmall && file.size <= MAX_LOGO_BYTES) return { ok: true, file };

    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return { ok: false, error: "Billedet kunne ikke behandles." };

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // WebP keeps a transparent background. Safari cannot make WebP and then quietly
    // returns a PNG, so we look at the type we actually got.
    let blob = await toBlob(canvas, "image/webp", 0.9);

    if (!blob || blob.size > MAX_LOGO_BYTES) {
      // Still too big (a photo): JPEG is smaller, but has no transparency, so white behind
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, "image/jpeg", 0.85);
    }
    if (!blob || blob.size > MAX_LOGO_BYTES) {
      return { ok: false, error: "Billedet er for stort. Vælg et mindre logo." };
    }
    return { ok: true, file: new File([blob], "logo", { type: blob.type }) };
  } finally {
    bitmap.close();
  }
}
