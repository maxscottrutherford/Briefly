/**
 * Ensures OpenAI and Pinecone environment variables required for ingest/retrieve are set.
 */
export function assertIngestEnv(): void {
  const missing: string[] = [];
  if (!process.env.OPENAI_API_KEY?.trim()) {
    missing.push("OPENAI_API_KEY");
  }
  if (!process.env.PINECONE_API_KEY?.trim()) {
    missing.push("PINECONE_API_KEY");
  }
  if (!process.env.PINECONE_INDEX?.trim()) {
    missing.push("PINECONE_INDEX");
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env.local and fill in values.`,
    );
  }
}
