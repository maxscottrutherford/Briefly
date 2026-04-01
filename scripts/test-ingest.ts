import { config } from "dotenv";
import { resolve } from "node:path";

// Load env before any module that reads process.env at import time (e.g. AI SDK).
config({ path: resolve(process.cwd(), ".env.local") });

async function main() {
  const { ingestDocument } = await import("@/lib/ingest");

  const sessionId = `test-${Date.now()}`;
  const filler =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. ".repeat(80);
  const result = await ingestDocument({
    sessionId,
    text: `Briefly ingest smoke test. ${filler}`,
  });
  console.log("ingestDocument result:", result);
  if (!result.success) {
    console.error(
      "Ingest failed — see [ingest] lines above for the underlying error.",
    );
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
