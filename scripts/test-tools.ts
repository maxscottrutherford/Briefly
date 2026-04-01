import { config } from "dotenv";
import { resolve } from "node:path";

/**
 * End-to-end smoke test for the same code paths as lib/tools.ts:
 * ingest_document → retrieve_chunks → generate_section (no LLM tool orchestration).
 */
config({ path: resolve(process.cwd(), ".env.local") });

async function main() {
  const { ingestDocument } = await import("@/lib/ingest");
  const { retrieveChunks } = await import("@/lib/retrieve");
  const { generateBriefingSection } = await import("@/lib/generate-section");

  const sessionId = `tools-test-${Date.now()}`;
  const article = [
    "Briefly tools integration test article.",
    "This service uses Next.js, TypeScript, Tailwind, Vercel AI SDK, OpenAI gpt-4o,",
    "text-embedding-3-small embeddings, and Pinecone for vector storage.",
    "The ingest step chunks text with tiktoken; retrieve runs semantic search.",
  ].join(" ");

  console.log("1) ingest_document …");
  const ingestResult = await ingestDocument({
    sessionId,
    text: `${article} ${"More padding. ".repeat(100)}`,
  });
  if (!ingestResult.success) {
    console.error("Ingest failed.");
    process.exitCode = 1;
    return;
  }
  console.log("   chunkCount:", ingestResult.chunkCount);

  console.log("2) retrieve_chunks …");
  const { chunks } = await retrieveChunks({
    sessionId,
    query: "What vector database does Briefly use?",
    topK: 5,
  });
  console.log("   chunks returned:", chunks.length);
  if (chunks.length === 0) {
    console.error("No chunks retrieved.");
    process.exitCode = 1;
    return;
  }

  console.log("3) generate_section (Summary) …");
  const { content } = await generateBriefingSection("Summary", chunks);
  if (!content.trim()) {
    console.error("Generated section empty (check OPENAI_API_KEY and quota).");
    process.exitCode = 1;
    return;
  }
  console.log("--- Summary preview ---\n", content.slice(0, 500), "\n…");
  console.log("Tools pipeline smoke test passed.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
