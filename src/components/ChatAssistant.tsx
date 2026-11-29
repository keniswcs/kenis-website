"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";

type ChatMessage = { role: "user" | "assistant"; content: string };
type DeepLink = { path: string; label: string };

type ChatResponse = {
  reply: string;
  deepLinks?: DeepLink[];
};

const CHAT_API =
  process.env.NEXT_PUBLIC_CHAT_API_URL?.replace(/\/$/, "") ||
  "https://app-dev.keniswcs.com/api/ai/chat";

const CHIPS = [
  "What is KenisWCS?",
  "How does WMS integration work?",
  "What AI operations do you offer?",
  "Explain the digital twin",
];

/** Map console deep links to marketing pages where possible. */
function marketingHref(path: string): string {
  if (path.startsWith("/twin") || path.includes("ai")) return "/ai-operations/";
  if (path.startsWith("/analytics")) return "/analytics/";
  if (path.startsWith("/inbound") || path.startsWith("/floor") || path.startsWith("/fulfillment")) {
    return "/platform/";
  }
  if (path.startsWith("/incidents")) return "/capabilities/";
  return "/platform/";
}

export function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [links, setLinks] = useState<DeepLink[]>([]);

  const chips = useMemo(() => CHIPS, []);

  async function ask(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setBusy(true);
    setError(null);
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    try {
      const res = await fetch(CHAT_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          mode: "guest",
        }),
      });
      if (!res.ok) {
        throw new Error((await res.text()) || `Chat failed (${res.status})`);
      }
      const body = (await res.json()) as ChatResponse;
      setMessages([...next, { role: "assistant", content: body.reply }]);
      setLinks(body.deepLinks ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat failed");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(input);
  }

  return (
    <div className="kenis-chat fixed bottom-20 right-4 z-[100] flex flex-col items-end gap-2 sm:bottom-16">
      {open ? (
        <div
          className="flex max-h-[min(70vh,560px)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-steel/50 bg-ink-raised shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
          role="dialog"
          aria-label="Kenis assistant"
        >
          <header className="flex items-center justify-between gap-2 border-b border-steel/40 bg-ink px-3 py-3">
            <div>
              <strong className="font-display text-foam">Kenis assistant</strong>
              <span className="mt-0.5 block text-xs text-mist">Product guide · no sign-in</span>
            </div>
            <button
              type="button"
              className="rounded-full border border-steel/60 px-3 py-1 text-xs text-mist hover:border-signal hover:text-foam"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              Close
            </button>
          </header>
          <div className="flex flex-wrap gap-1.5 border-b border-steel/40 px-3 py-2">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                disabled={busy}
                onClick={() => void ask(c)}
                className="rounded-full border border-steel/50 px-2.5 py-1 text-[0.7rem] text-mist hover:border-signal hover:text-foam disabled:opacity-50"
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex flex-1 flex-col gap-2 overflow-auto px-3 py-3">
            {messages.length === 0 && (
              <p className="text-sm text-mist">
                Ask about KENIS features, WMS integration, AI operations, or the digital twin.
              </p>
            )}
            {messages.map((m, i) => (
              <div
                key={`${m.role}-${i}`}
                className={`max-w-[95%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm leading-snug ${
                  m.role === "user"
                    ? "self-end bg-steel/40 text-foam"
                    : "self-start bg-ink text-foam/95"
                }`}
              >
                {m.content}
              </div>
            ))}
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 text-sm">
                {links.map((d) => (
                  <Link
                    key={d.path}
                    href={marketingHref(d.path)}
                    className="rounded-full border border-signal/40 px-2.5 py-1 text-signal-bright hover:bg-signal/10"
                  >
                    {d.label}
                  </Link>
                ))}
                <Link
                  href="/contact/"
                  className="rounded-full border border-steel/50 px-2.5 py-1 text-mist hover:text-foam"
                >
                  Contact us
                </Link>
              </div>
            )}
            {error && (
              <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-2 py-1.5 text-xs text-red-200">
                {error}
              </p>
            )}
          </div>
          <form className="flex gap-2 border-t border-steel/40 p-2" onSubmit={onSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question…"
              maxLength={2000}
              disabled={busy}
              className="min-w-0 flex-1 rounded-xl border border-steel/50 bg-ink px-3 py-2 text-sm text-foam outline-none placeholder:text-mist/70 focus:border-signal"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-xl bg-signal px-3 py-2 text-sm font-medium text-ink disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-full bg-signal px-4 py-2.5 text-sm font-medium text-ink shadow-[0_6px_20px_rgba(0,0,0,0.35)] hover:bg-signal-bright"
      >
        {open ? "Hide assistant" : "Ask about KenisWCS"}
      </button>
    </div>
  );
}
