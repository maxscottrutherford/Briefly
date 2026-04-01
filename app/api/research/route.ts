import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText, stepCountIs } from "ai";
import { z } from "zod";
import { assertIngestEnv } from "@/lib/env";
import { ingestDocument } from "@/lib/ingest";
import { agentTools } from "@/lib/tools";

export const runtime = "nodejs";
/** Vercel / long-running: adjust if your host allows more. */
export const maxDuration = 60;

const requestSchema = z
  .object({
    url: z.string().optional(),
    text: z.string().optional(),
    sessionId: z.string().min(1).optional(),
  })
  .refine(
    (body) => Boolean(body.url?.trim()) || Boolean(body.text?.trim()),
    { message: "Provide a non-empty url or text.", path: ["url"] },
  );

/**
 * POST /api/research — ingests the document, then streams the tool-using agent (retrieve + generate sections).
 */
export async function POST(req: Request) {
  try {
    assertIngestEnv();

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return NextResponse.json(
        { message: "Expected a JSON body." },
        { status: 400 },
      );
    }

    const parsed = requestSchema.safeParse(json);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => i.message).join(" ");
      return NextResponse.json(
        { message: message || "Invalid request body." },
        { status: 400 },
      );
    }

    const { url, text } = parsed.data;
    const sessionId = parsed.data.sessionId?.trim() || randomUUID();

    const ingestResult = await ingestDocument({
      url: url?.trim() || undefined,
      text: text?.trim() || undefined,
      sessionId,
    });

    if (!ingestResult.success) {
      return NextResponse.json(
        {
          message:
            "Could not ingest the document. Check the URL, text, and API configuration.",
        },
        { status: 400 },
      );
    }

    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const result = streamText({
      model: openai.chat("gpt-4o"),
      tools: agentTools,
      activeTools: ["retrieve_chunks", "generate_section"],
      stopWhen: stepCountIs(24),
      system: `You are Briefly, an AI research agent. The user's source is already ingested into Pinecone.

Session ID (pass to every retrieve_chunks call as sessionId): ${sessionId}
Chunks ingested: ${ingestResult.chunkCount}

Produce a four-part briefing. For each part, in order:
1. Summary
2. Tech Stack Breakdown
3. Key Concepts
4. Interview / Review Questions

For each part:
- Call retrieve_chunks with sessionId "${sessionId}", topK 5 unless you need more, and a query targeted at that section.
- Call generate_section with sectionName exactly as listed above (same spelling and punctuation) and context equal to the string array from retrieve_chunks.

After all eight tool calls (four retrieve + four generate pairs), write one markdown reply for the user: use ## with the section title, then the body returned from generate_section for that section. Do not invent facts beyond the tool outputs.`,
      prompt: url?.trim()
        ? `The user submitted this URL (content is already ingested): ${url.trim()}\nComplete the briefing workflow.`
        : `The user submitted pasted text (already ingested). Complete the briefing workflow.`,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected error.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
