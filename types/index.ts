/** Namespace key for Pinecone vectors in a single research session. */
export type SessionId = string;

/** Payload for ingesting a URL or pasted text into Pinecone for one session. */
export type IngestDocumentInput = {
  url?: string;
  text?: string;
  sessionId: SessionId;
};

/** Payload for semantic search within one session namespace (defaults to top 5). */
export type RetrieveChunksInput = {
  query: string;
  sessionId: SessionId;
  topK?: number;
};

/** Briefing section identifiers aligned with the four UI sections. */
export type BriefingSectionId =
  | "summary"
  | "techStack"
  | "keyConcepts"
  | "questions";
