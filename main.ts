// Cutest Kitten Picture Showdown — make.fun bounty
// u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115
// Writes one AI-generated kitten picture to /output/entry.png.
// Deterministic, no network, no secrets: the picture is vendored as
// kitten.png and copied verbatim; the program only checks it against the
// gate.
//
// The picture: a tiny cream-and-ginger kitten asleep curled inside an
// oversized hand-knitted wool slipper, chin resting on the edge, one soft
// paw tucked under it, in golden morning light. The kitten fills the frame
// and the scene reads instantly — a small, warm, fresh moment rather than a
// plain portrait. 832x832, 894,585 bytes: inside the gate (whole PNG, at
// most 1 MiB, at most 1024x1024).
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "kitten.png");
const buf = readFileSync(src);

// Gate: whole PNG, at most 1 MiB, at most 1024x1024 pixels.
if (buf.length > 1048576) {
  throw new Error(`entry.png too big: ${buf.length} bytes (max 1048576)`);
}
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!buf.subarray(0, 8).equals(pngMagic)) {
  throw new Error("kitten.png is not a well-formed PNG (bad signature)");
}
// First chunk must be IHDR, exactly 13 bytes of data, with a valid
// 4-letter chunk name; chunk names are ASCII letters only (bit 5 of the
// first letter marks ancillary chunks, so case matters and is checked).
function chunkNameAt(offset: number): string {
  const name = buf.toString("ascii", offset + 4, offset + 8);
  if (!/^[A-Za-z]{4}$/.test(name)) {
    throw new Error(`invalid PNG chunk name at offset ${offset}: ${JSON.stringify(name)}`);
  }
  return name;
}
if (buf.readUInt32BE(8) !== 13 || chunkNameAt(8) !== "IHDR") {
  throw new Error("kitten.png is not a well-formed PNG (first chunk is not a 13-byte IHDR)");
}
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
const bitDepth = buf[24];
const colorType = buf[25];
if (![1, 2, 4, 8, 16].includes(bitDepth) || ![0, 2, 3, 4, 6].includes(colorType)) {
  throw new Error(`kitten.png has an invalid IHDR (bit depth ${bitDepth}, color type ${colorType})`);
}
if (width === 0 || height === 0) {
  throw new Error("kitten.png has a zero dimension in its IHDR");
}
// The file must end with a well-formed IEND chunk: 0 length, name IEND.
if (
  buf.length < 12 ||
  buf.readUInt32BE(buf.length - 12) !== 0 ||
  chunkNameAt(buf.length - 12) !== "IEND"
) {
  throw new Error("kitten.png is truncated (no IEND trailer chunk)");
}
if (width > 1024 || height > 1024) {
  throw new Error(`entry.png too large: ${width}x${height} (max 1024x1024)`);
}

mkdirSync("/output", { recursive: true });
copyFileSync(src, "/output/entry.png");
const out = statSync("/output/entry.png");
if (out.size !== buf.length || !readFileSync("/output/entry.png").equals(buf)) {
  throw new Error("copy to /output/entry.png did not reproduce kitten.png byte-for-byte");
}
console.log(
  `Wrote /output/entry.png: ${width}x${height}, ${out.size} bytes`,
);
