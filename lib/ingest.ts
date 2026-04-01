import { load } from "cheerio";
import { embedMany } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import type { IngestDocumentInput } from "@/types";
import { assertIngestEnv } from "@/lib/env";
import { chunkTextByTokens } from "@/lib/chunk";
import { getPineconeIndex } from "@/lib/pinecone";

const PINECONE_UPSERT_BATCH = 100;
const FETCH_TIMEOUT_MS = 30_000;

/**
 * Fetches a URL or uses raw text, chunks with token overlap, embeds, and upserts into Pinecone.
 */
export async function ingestDocument(
  input: IngestDocumentInput,
): Promise<{ success: boolean; chunkCount: number }> {
  try {
    assertIngestEnv();

    const url = input.url?.trim();
    const text = input.text?.trim();
    const sessionId = input.sessionId?.trim();

    if (!sessionId) {
      return { success: false, chunkCount: 0 };
    }

    let body: string;
    try {
      body = await resolveBodyText({ url, text });
    } catch (error) {
      console.error(
        "[ingest] resolveBodyText:",
        error instanceof Error ? error.message : error,
      );
      return { success: false, chunkCount: 0 };
    }

    const chunks = chunkTextByTokens(body);
    if (chunks.length === 0) {
      console.error("[ingest] No chunks produced after tokenization.");
      return { success: false, chunkCount: 0 };
    }

    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const { embeddings } = await embedMany({
      model: openai.embedding("text-embedding-3-small"),
      values: chunks,
    });

    const index = getPineconeIndex();

    for (let offset = 0; offset < chunks.length; offset += PINECONE_UPSERT_BATCH) {
      const batchEnd = Math.min(offset + PINECONE_UPSERT_BATCH, chunks.length);
      const records = [];
      for (let i = offset; i < batchEnd; i++) {
        records.push({
          id: `${sessionId}-chunk-${i}`,
          values: embeddings[i],
          metadata: {
            text: chunks[i],
            chunkIndex: i,
          },
        });
      }
      await index.upsert({ records, namespace: sessionId });
    }

    return { success: true, chunkCount: chunks.length };
  } catch (error) {
    console.error(
      "[ingest]",
      error instanceof Error ? error.message : error,
      error instanceof Error && error.cause ? error.cause : "",
    );
    return { success: false, chunkCount: 0 };
  }
}

type ResolveArgs = { url?: string; text?: string };

/**
 * Loads article text from a URL (HTML stripped) or returns pasted text.
 */
async function resolveBodyText(input: ResolveArgs): Promise<string> {
  try {
    const url = input.url?.trim();
    const text = input.text?.trim();

    if (url) {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Briefly/1.0 (+https://github.com)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`Fetch failed with status ${response.status}`);
      }

      const html = await response.text();
      const $ = load(html);
      $("script, style, noscript, svg").remove();
      const fromBody = $("body").text().trim();
      const extracted = (fromBody || $.root().text())
        .replace(/\s+/g, " ")
        .trim();
      if (!extracted) {
        throw new Error("No text extracted from URL.");
      }
      return extracted;
    }

    if (text) {
      return text;
    }

    throw new Error("Provide either url or text.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load content.";
    throw new Error(message);
  }
}
