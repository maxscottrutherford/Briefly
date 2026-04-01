import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

/**
 * Calls gpt-4o with retrieved excerpts to produce one briefing section body.
 */
export async function generateBriefingSection(
  sectionName: string,
  context: string[],
): Promise<{ content: string }> {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      return { content: "" };
    }

    const openai = createOpenAI({ apiKey });
    const contextBlock =
      context.length > 0
        ? context
            .map((chunk, i) => `--- Excerpt ${i + 1} ---\n${chunk}`)
            .join("\n\n")
        : "(No source excerpts provided.)";

    const { text } = await generateText({
      model: openai.chat("gpt-4o"),
      system:
        "You write concise, accurate briefing sections for software engineers. Ground claims only in the provided excerpts; do not invent facts. If excerpts are insufficient, say so briefly.",
      prompt: `Section to write: ${sectionName}

Source excerpts:
${contextBlock}

Output only the body of this section (well-formed paragraphs).`,
    });

    return { content: text.trim() };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Generation failed.";
    console.error("[generate-section]", message);
    return { content: "" };
  }
}
