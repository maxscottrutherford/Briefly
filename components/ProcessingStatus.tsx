export type ProcessingStatusProps = {
  status: "loading" | "error" | "success";
  steps?: readonly string[];
  errorMessage?: string;
};

/**
 * Shows streamed agent step labels during research (loading), completion (success), or failure (error).
 */
export function ProcessingStatus({
  status,
  steps = [],
  errorMessage,
}: ProcessingStatusProps) {
  if (status === "error") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-medium">Processing failed</p>
        <p className="mt-1 text-sm">{errorMessage ?? "Please go back and try again."}</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
        <p className="font-medium">Briefing ready</p>
        <p className="mt-1 text-sm">Streaming will appear here in a later step.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-900/40">
      <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">Working…</p>
      <ul className="list-inside list-disc text-sm text-neutral-600 dark:text-neutral-400">
        {steps.length === 0 ? (
          <li>Waiting for status updates…</li>
        ) : (
          steps.map((step) => <li key={step}>{step}</li>)
        )}
      </ul>
    </div>
  );
}
