const LOGO_TYPES: { mime: string; signature: number[] }[] = [
  { mime: "image/png", signature: [0x89, 0x50, 0x4e, 0x47] },
  { mime: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
]

export function logoMimeType(content: Buffer): string | null {
  return LOGO_TYPES.find(({ signature }) => signature.every((byte, index) => content[index] === byte))?.mime ?? null
}
