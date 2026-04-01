import { get_encoding } from "@dqbd/tiktoken";
import type { Tiktoken } from "@dqbd/tiktoken";

const CHUNK_TOKEN_SIZE = 500;
const CHUNK_TOKEN_OVERLAP = 50;
const CHUNK_STEP = CHUNK_TOKEN_SIZE - CHUNK_TOKEN_OVERLAP;

let encoder: Tiktoken | null = null;

function getEncoder(): Tiktoken {
  if (!encoder) {
    encoder = get_encoding("cl100k_base");
  }
  return encoder;
}

/**
 * Splits plain text into overlapping token windows (~500 tokens, 50 overlap) for embedding.
 */
export function chunkTextByTokens(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [];
  }

  try {
    const enc = getEncoder();
    const tokens = enc.encode_ordinary(trimmed);
    if (tokens.length === 0) {
      return [];
    }

    const chunks: string[] = [];
    const decoder = new TextDecoder("utf-8");

    for (let start = 0; start < tokens.length; start += CHUNK_STEP) {
      const slice = tokens.subarray(
        start,
        Math.min(start + CHUNK_TOKEN_SIZE, tokens.length),
      );
      if (slice.length === 0) {
        break;
      }
      const bytes = enc.decode(slice);
      const chunk = decoder.decode(bytes).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      if (start + CHUNK_TOKEN_SIZE >= tokens.length) {
        break;
      }
    }

    return chunks;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chunking failed.";
    throw new Error(message);
  }
}
