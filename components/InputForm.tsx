"use client";

import type { FormEvent } from "react";

export type InputFormStatus = "loading" | "error" | "success";

export type InputFormProps = {
  status: InputFormStatus;
  errorMessage?: string;
  onSubmit: (payload: { url?: string; text?: string }) => void;
};

/**
 * URL or pasted text input with submit. Handles loading, error, and idle (success) states.
 */
export function InputForm({
  status,
  errorMessage,
  onSubmit,
}: InputFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const urlRaw = formData.get("url");
    const textRaw = formData.get("text");
    const url = typeof urlRaw === "string" && urlRaw.trim() ? urlRaw.trim() : undefined;
    const text = typeof textRaw === "string" && textRaw.trim() ? textRaw.trim() : undefined;
    onSubmit({ url, text });
  }

  if (status === "loading") {
    return (
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-6 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-400">
        Starting research…
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-950"
    >
      {status === "error" ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {errorMessage ?? "Something went wrong. Try again."}
        </p>
      ) : null}
      <label className="flex flex-col gap-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">
        URL (optional)
        <input
          name="url"
          type="url"
          placeholder="https://…"
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-base font-normal text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">
        Or paste text
        <textarea
          name="text"
          rows={8}
          placeholder="Paste article or notes here…"
          className="resize-y rounded border border-neutral-300 bg-white px-3 py-2 text-base font-normal text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
        />
      </label>
      <button
        type="submit"
        className="rounded bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white"
      >
        Research This
      </button>
    </form>
  );
}
