import type { Index } from "@pinecone-database/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { assertIngestEnv } from "@/lib/env";

let cachedIndex: Index | null = null;

/**
 * Returns the shared Pinecone index client for the configured `PINECONE_INDEX`.
 */
export function getPineconeIndex(): Index {
  assertIngestEnv();
  const apiKey = process.env.PINECONE_API_KEY!.trim();
  const indexName = process.env.PINECONE_INDEX!.trim();

  if (!cachedIndex) {
    const client = new Pinecone({ apiKey });
    cachedIndex = client.index(indexName);
  }

  return cachedIndex;
}
