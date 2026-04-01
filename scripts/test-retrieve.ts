import { config } from "dotenv";
import { resolve } from "node:path";

config({ path: resolve(process.cwd(), ".env.local") });

async function main() {
  const { ingestDocument } = await import("@/lib/ingest");
  const { retrieveChunks } = await import("@/lib/retrieve");

  const sessionId = `retrieve-test-${Date.now()}`;
  const needle =
    "UNIQUE_RETRIEVE_MARKER_7f3a_briefly smoke test phrase for semantic search.";

  const ingestResult = await ingestDocument({
    sessionId,
    text: `${needle} ${"Padding text. ".repeat(120)}`,
  });

  if (!ingestResult.success) {
    console.error("Ingest failed; cannot test retrieve.");
    process.exitCode = 1;
    return;
  }

  console.log("Ingest ok, chunkCount:", ingestResult.chunkCount);

  const { chunks } = await retrieveChunks({
    sessionId,
    query: "briefly smoke test phrase semantic search",
    topK: 5,
  });

  console.log("retrieveChunks count:", chunks.length);
  console.log("First chunk preview:", chunks[0]?.slice(0, 200) ?? "(none)");

  const found = chunks.some((c) => c.includes("UNIQUE_RETRIEVE_MARKER"));
  if (!found) {
    console.error(
      "Expected at least one chunk containing the ingest marker — retrieval may be misconfigured.",
    );
    process.exitCode = 1;
  } else {
    console.log("Retrieve test passed (marker found in at least one chunk).");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
