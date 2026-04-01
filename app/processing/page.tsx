"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BriefingOutput } from "@/components/BriefingOutput";
import { ProcessingStatus } from "@/components/ProcessingStatus";
import {
  buildResearchStatusSteps,
  parseBriefingMarkdown,
  PENDING_RESEARCH_KEY,
  type PendingResearchPayload,
} from "@/lib/research-ui";

export default function ProcessingPage() {
  const router = useRouter();
  const [payload, setPayload] = useState<PendingResearchPayload | null | undefined>(
    undefined,
  );
  const started = useRef(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/research",
        prepareSendMessagesRequest: async () => {
          const raw = sessionStorage.getItem(PENDING_RESEARCH_KEY);
          if (!raw) {
            throw new Error("Missing research session. Go back and submit again.");
          }
          let data: PendingResearchPayload;
          try {
            data = JSON.parse(raw) as PendingResearchPayload;
          } catch {
            throw new Error("Invalid session data.");
          }
          sessionStorage.removeItem(PENDING_RESEARCH_KEY);
          return {
            body: {
              url: data.url,
              text: data.text,
              sessionId: data.sessionId,
            },
          };
        },
      }),
    [],
  );

  const { messages, sendMessage, status, error, stop } = useChat<UIMessage>({
    transport,
  });

  useEffect(() => {
    const raw = sessionStorage.getItem(PENDING_RESEARCH_KEY);
    if (!raw) {
      setPayload(null);
      return;
    }
    try {
      const p = JSON.parse(raw) as PendingResearchPayload;
      if (!p.sessionId || (!p.url?.trim() && !p.text?.trim())) {
        setPayload(null);
        return;
      }
      setPayload(p);
    } catch {
      setPayload(null);
    }
  }, []);

  useEffect(() => {
    if (payload === undefined || payload === null || started.current) {
      return;
    }
    started.current = true;
    void sendMessage({ text: "Generate the briefing." });
  }, [payload, sendMessage]);

  const assistantText = useMemo(() => {
    const assistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!assistant?.parts) {
      return "";
    }
    return assistant.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join("");
  }, [messages]);

  const sections = useMemo(
    () => parseBriefingMarkdown(assistantText),
    [assistantText],
  );

  const steps = useMemo(
    () => buildResearchStatusSteps(messages, status),
    [messages, status],
  );

  const processingStatus: "loading" | "error" | "success" = error
    ? "error"
    : status === "ready"
      ? "success"
      : "loading";

  const briefingStatus: "loading" | "error" | "success" = error
    ? "error"
    : status === "ready"
      ? "success"
      : "loading";

  const errorMessage =
    error instanceof Error ? error.message : error ? String(error) : undefined;

  const handleResearchElsewhere = useCallback(() => {
    stop();
    router.push("/");
  }, [router, stop]);

  if (payload === undefined) {
    return (
      <main className="min-h-screen bg-neutral-100 px-4 py-12 dark:bg-neutral-950">
        <div className="mx-auto max-w-3xl text-neutral-600 dark:text-neutral-400">
          Loading…
        </div>
      </main>
    );
  }

  if (payload === null) {
    return (
      <main className="min-h-screen bg-neutral-100 px-4 py-12 dark:bg-neutral-950">
        <div className="mx-auto max-w-3xl space-y-4">
          <Link
            href="/"
            className="text-sm text-neutral-600 underline-offset-4 hover:underline dark:text-neutral-400"
          >
            ← Back
          </Link>
          <p className="text-neutral-800 dark:text-neutral-200">
            No research session found. Start from the home page.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-12 dark:bg-neutral-950">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm text-neutral-600 underline-offset-4 hover:underline dark:text-neutral-400"
            >
              ← Back
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
              Research
            </h1>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Session <span className="font-mono text-xs">{payload.sessionId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleResearchElsewhere}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Research something else
          </button>
        </div>

        <ProcessingStatus
          status={processingStatus}
          steps={steps}
          errorMessage={errorMessage}
        />

        <BriefingOutput
          status={briefingStatus}
          sections={sections}
          errorMessage={errorMessage}
          streamingMarkdown={assistantText}
          textToCopy={status === "ready" ? assistantText : undefined}
        />
      </div>
    </main>
  );
}
