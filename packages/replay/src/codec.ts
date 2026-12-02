/*
 * Link encoding: JSON -> deflate -> base64url. Carried in the URL fragment, so the
 * design never reaches a server. Input from a link is untrusted: size is capped
 * while inflating and the result is validated against the envelope schema.
 */
import { envelope, type Envelope } from "./envelope.ts";

/** Largest envelope accepted after inflating. A design is a few kilobytes. */
export const MAX_DECODED_BYTES = 256 * 1024;
/** Longest encoded text accepted. */
export const MAX_ENCODED_CHARS = 64 * 1024;

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function toBase64Url(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!, b = bytes[i + 1], c = bytes[i + 2];
    out += ALPHABET[a >> 2]! + ALPHABET[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    if (b !== undefined) out += ALPHABET[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    if (c !== undefined) out += ALPHABET[c & 63]!;
  }
  return out;
}

function fromBase64Url(text: string): Uint8Array | null {
  if (text.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let n = 0, acc = 0, bits = 0;
  for (let i = 0; i < text.length; i++) {
    const v = ALPHABET.indexOf(text[i]!);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (acc >> bits) & 255;
    }
  }
  return out.subarray(0, n);
}

function streamOf(bytes: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes); c.close(); } });
}

async function pump(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

export async function encodeReplay(env: Envelope): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(env));
  const stream = streamOf(json).pipeThrough(new CompressionStream("deflate-raw") as unknown as TransformStream<Uint8Array, Uint8Array>);
  const bytes = await pump(stream, Number.MAX_SAFE_INTEGER);
  return toBase64Url(bytes!);
}

/** Returns null for anything that is not a well-formed envelope within the size limits. */
export async function decodeReplay(text: string): Promise<Envelope | null> {
  if (text.length === 0 || text.length > MAX_ENCODED_CHARS) return null;
  const packed = fromBase64Url(text);
  if (!packed) return null;
  try {
    const stream = streamOf(packed).pipeThrough(new DecompressionStream("deflate-raw") as unknown as TransformStream<Uint8Array, Uint8Array>);
    const bytes = await pump(stream, MAX_DECODED_BYTES);
    if (!bytes) return null;
    const parsed = envelope.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
