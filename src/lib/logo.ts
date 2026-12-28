// A venue logo is a small PNG, JPEG or WebP. SVG is left out on purpose: it can contain script.
export const MAX_LOGO_BYTES = 500 * 1024;

export type LogoType = "image/png" | "image/jpeg" | "image/webp";

// The type comes from the first bytes of the file. The file name and the type the
// browser reports are chosen by the sender, so they prove nothing.
export function sniffLogoType(bytes: Uint8Array): LogoType | undefined {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  // "RIFF" ???? "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return undefined;
}

export type ParsedLogo =
  | { ok: true; contentType: LogoType; data: Buffer }
  | { ok: false; error: string };

export async function parseLogo(file: unknown): Promise<ParsedLogo> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Vælg en billedfil." };
  }
  if (file.size > MAX_LOGO_BYTES) {
    return { ok: false, error: "Logoet må højst fylde 500 kB." };
  }
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniffLogoType(data);
  if (!contentType) {
    return { ok: false, error: "Logoet skal være en PNG-, JPEG- eller WebP-fil." };
  }
  return { ok: true, contentType, data };
}
