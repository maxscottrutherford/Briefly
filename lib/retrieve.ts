import { embed } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import type { RetrieveChunksInput } from "@/types";
import { assertIngestEnv } from "@/lib/env";
import { getPineconeIndex } from "@/lib/pinecone";

const DEFAULT_TOP_K = 5;
const MAX_TOP_K = 100;

/**
 * Embeds the query, searches the session namespace in Pinecone, and returns chunk texts (metadata).
 */
export async function retrieveChunks(
  input: RetrieveChunksInput,
): Promise<{ chunks: string[] }> {
  try {
    assertIngestEnv();

    const query = input.query?.trim();
    const sessionId = input.sessionId?.trim();
    const topK = Math.min(
      input.topK ?? DEFAULT_TOP_K,
      MAX_TOP_K,
    );

    if (!query || !sessionId) {
      return { chunks: [] };
    }

    if (topK < 1) {
      return { chunks: [] };
    }

    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const { embedding } = await embed({
      model: openai.embedding("text-embedding-3-small"),
      value: query,
    });

    const index = getPineconeIndex();
    const { matches } = await index.query({
      vector: embedding,
      topK,
      namespace: sessionId,
      includeMetadata: true,
    });

    const chunks: string[] = [];
    for (const match of matches) {
      const raw = match.metadata?.text;
      const text = typeof raw === "string" ? raw : undefined;
      if (typeof text === "string" && text.length > 0) {
        chunks.push(text);
      }
    }

    return { chunks };
  } catch (error) {
    console.error(
      "[retrieve]",
      error instanceof Error ? error.message : error,
    );
    return { chunks: [] };
  }
}
