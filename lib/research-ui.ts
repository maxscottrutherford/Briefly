import type { UIMessage } from "ai";

/** sessionStorage key for handoff from `/` to `/processing`. */
export const PENDING_RESEARCH_KEY = "briefly-pending-research";

export type PendingResearchPayload = {
  url?: string;
  text?: string;
  sessionId: string;
};

const SECTION_TITLES = [
  "Summary",
  "Tech Stack Breakdown",
  "Key Concepts",
  "Interview / Review Questions",
] as const;

type SectionKey = "summary" | "techStack" | "keyConcepts" | "questions";

/**
 * Maps streamed assistant markdown (## headings) into the four briefing fields.
 */
export function parseBriefingMarkdown(
  markdown: string,
): Partial<Record<SectionKey, string>> {
  const out: Partial<Record<SectionKey, string>> = {};
  if (!markdown.trim()) {
    return out;
  }

  for (let i = 0; i < SECTION_TITLES.length; i++) {
    const title = SECTION_TITLES[i];
    const key = ["summary", "techStack", "keyConcepts", "questions"][i] as SectionKey;
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(
      `^##\\s*${escaped}\\s*\\r?\\n([\\s\\S]*?)(?=^##\\s|$)`,
      "im",
    );
    const m = markdown.match(re);
    if (m?.[1]) {
      out[key] = m[1].trim();
    }
  }
  return out;
}

/**
 * Derives user-facing status lines from chat messages and tool parts (matches PLANNING.md).
 */
export function buildResearchStatusSteps(
  messages: UIMessage[],
  chatStatus: string,
): string[] {
  const steps: string[] = [];

  if (
    chatStatus === "submitted" ||
    chatStatus === "streaming" ||
    messages.length > 0
  ) {
    steps.push("Fetching content...");
    steps.push("Chunking and embedding document...");
  }

  const assistant = [...messages].reverse().find((m) => m.role === "assistant");
  if (!assistant?.parts) {
    return steps;
  }

  let addedRetrieve = false;
  for (const part of assistant.parts) {
    if (part.type === "tool-retrieve_chunks") {
      if (!addedRetrieve) {
        steps.push("Retrieving relevant sections...");
        addedRetrieve = true;
      }
    }
    if (part.type === "tool-generate_section") {
      const input =
        "input" in part && part.input && typeof part.input === "object"
          ? (part.input as { sectionName?: string })
          : undefined;
      const label = sectionNameToStatusLine(input?.sectionName ?? "");
      if (label && !steps.includes(label)) {
        steps.push(label);
      }
    }
  }

  return steps;
}

function sectionNameToStatusLine(sectionName: string): string | null {
  const n = sectionName.toLowerCase();
  if (n.includes("summary")) {
    return "Generating summary...";
  }
  if (n.includes("tech stack")) {
    return "Generating tech stack breakdown...";
  }
  if (n.includes("key concept")) {
    return "Generating key concepts...";
  }
  if (n.includes("interview") || n.includes("review question")) {
    return "Generating questions...";
  }
  if (sectionName.trim()) {
    return `Generating ${sectionName}...`;
  }
  return null;
}
