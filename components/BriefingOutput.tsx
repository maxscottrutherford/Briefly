export type BriefingOutputProps = {
  status: "loading" | "error" | "success";
  sections?: Partial<
    Record<"summary" | "techStack" | "keyConcepts" | "questions", string>
  >;
  /** Raw assistant markdown while streaming (fallback when sections are incomplete). */
  streamingMarkdown?: string;
  /** Full markdown to copy when the run completes (e.g. assistant output). */
  textToCopy?: string;
  errorMessage?: string;
};

const SECTION_LABELS: Record<
  keyof NonNullable<BriefingOutputProps["sections"]>,
  string
> = {
  summary: "Summary",
  techStack: "Tech Stack Breakdown",
  keyConcepts: "Key Concepts",
  questions: "Interview / Review Questions",
};

/**
 * Renders the four briefing sections as they stream in, plus loading and error states.
 */
export function BriefingOutput({
  status,
  sections,
  streamingMarkdown,
  textToCopy,
  errorMessage,
}: BriefingOutputProps) {
  if (status === "error") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-medium">Could not generate briefing</p>
        <p className="mt-1 text-sm">{errorMessage ?? "Please try again."}</p>
      </div>
    );
  }

  const keys = Object.keys(SECTION_LABELS) as Array<keyof typeof SECTION_LABELS>;
  const hasParsedSections = keys.some((key) => sections?.[key]?.trim());

  if (status === "loading" && !hasParsedSections && !streamingMarkdown?.trim()) {
    return (
      <div className="animate-pulse space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-700 dark:bg-neutral-900/40">
        <div className="h-4 w-1/3 rounded bg-neutral-200 dark:bg-neutral-700" />
        <div className="h-24 rounded bg-neutral-200 dark:bg-neutral-700" />
        <div className="h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-700" />
      </div>
    );
  }

  if (status === "loading" && !hasParsedSections && streamingMarkdown?.trim()) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-700 dark:bg-neutral-950">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Draft (streaming)
        </p>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {streamingMarkdown}
        </div>
      </div>
    );
  }

  const canCopy =
    status === "success" && Boolean(textToCopy?.trim());

  return (
    <div className="space-y-6">
      {canCopy ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (textToCopy?.trim()) {
                void navigator.clipboard.writeText(textToCopy.trim());
              }
            }}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Copy to clipboard
          </button>
        </div>
      ) : null}
      <div className="space-y-8">
        {keys.map((key) => (
          <section key={key} className="rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-700 dark:bg-neutral-950">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {SECTION_LABELS[key]}
            </h2>
            <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
              {sections?.[key]?.trim() ? sections[key] : "—"}
            </div>
          </section>
        ))}
        {status === "loading" ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Still streaming…</p>
        ) : null}
      </div>
    </div>
  );
}
