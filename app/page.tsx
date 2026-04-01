"use client";

import { InputForm } from "@/components/InputForm";
import { PENDING_RESEARCH_KEY } from "@/lib/research-ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "error" | "success">("success");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-12 dark:bg-neutral-950">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-2 text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          Briefly
        </h1>
        <p className="mb-8 text-neutral-600 dark:text-neutral-400">
          Paste a URL or raw text. The agent will ingest it and produce a structured briefing.
        </p>
        <InputForm
          status={status}
          errorMessage={errorMessage}
          onSubmit={async ({ url, text }) => {
            if (!url && !text) {
              setStatus("error");
              setErrorMessage("Enter a URL or paste some text.");
              return;
            }
            setErrorMessage(undefined);
            setStatus("loading");
            try {
              const sessionId = crypto.randomUUID();
              const payload = JSON.stringify({
                url: url ?? undefined,
                text: text ?? undefined,
                sessionId,
              });
              sessionStorage.setItem(PENDING_RESEARCH_KEY, payload);
              router.push("/processing");
            } catch {
              setStatus("error");
              setErrorMessage("Could not start research.");
            }
          }}
        />
      </div>
    </main>
  );
}
