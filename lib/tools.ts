import { tool, type ToolSet } from "ai";
import { z } from "zod";
import { ingestDocument } from "@/lib/ingest";
import { retrieveChunks } from "@/lib/retrieve";
import { generateBriefingSection } from "@/lib/generate-section";

/**
 * Ingest URL or text into Pinecone for a session (chunk, embed, upsert).
 */
const ingestDocumentTool = tool({
  description:
    "Fetch content from a URL or use pasted text, then chunk, embed (text-embedding-3-small), and upsert vectors into Pinecone for this session. Call once per research run before retrieve_chunks.",
  inputSchema: z
    .object({
      url: z
        .string()
        .optional()
        .describe("HTTP(S) URL to fetch; HTML is stripped to readable text."),
      text: z
        .string()
        .optional()
        .describe("Raw document text when no URL is provided."),
      sessionId: z
        .string()
        .min(1)
        .describe("Session identifier; used as the Pinecone namespace."),
    })
    .refine(
      (input) => Boolean(input.url?.trim()) || Boolean(input.text?.trim()),
      { message: "Provide a non-empty url or text." },
    ),
  execute: async (input) => ingestDocument(input),
});

/**
 * Embed a query and return top matching chunks from the session namespace.
 */
const retrieveChunksTool = tool({
  description:
    "Semantic search over ingested content for this session. Embeds the query and returns the most relevant chunk texts from Pinecone (default 5). Use before generate_section.",
  inputSchema: z.object({
    query: z
      .string()
      .min(1)
      .describe("Natural-language query for what to retrieve."),
    sessionId: z
      .string()
      .min(1)
      .describe("Same session id passed to ingest_document."),
    topK: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Max chunks to return (default 5)."),
  }),
  execute: async (input) => retrieveChunks(input),
});

/**
 * Generate one briefing section from retrieved context with gpt-4o.
 */
const generateSectionTool = tool({
  description:
    "Write a single section of the briefing (e.g. Summary, Tech stack breakdown) using gpt-4o and context strings from retrieve_chunks.",
  inputSchema: z.object({
    sectionName: z
      .string()
      .min(1)
      .describe("Which section to write (label as in the final briefing)."),
    context: z
      .array(z.string())
      .describe("Excerpts returned by retrieve_chunks."),
  }),
  execute: async ({ sectionName, context }) =>
    generateBriefingSection(sectionName, context),
});

/**
 * Agent tools: ingest_document, retrieve_chunks, generate_section.
 */
export const agentTools = {
  ingest_document: ingestDocumentTool,
  retrieve_chunks: retrieveChunksTool,
  generate_section: generateSectionTool,
} satisfies ToolSet;
