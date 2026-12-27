"use client";

import Script from "next/script";
import { useRef, useState, type FormEvent } from "react";
import { subscribe } from "@/lib/newsletter";
import { TURNSTILE_SITEKEY } from "@/lib/site";
import MailLink from "./MailLink";

type Status = "idle" | "pending" | "success" | "unchecked" | "error";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme: "light";
          size: "compact" | "flexible";
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

const linkClass =
  "border-b border-ink/30 text-ink transition-colors hover:border-bottle hover:text-bottle";

/** "Letters from the desk" signup, sent through the /api/contact form relay. */
export default function Newsletter() {
  const [status, setStatus] = useState<Status>("idle");
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const token = useRef("");

  function renderTurnstile() {
    if (!widgetRef.current || !window.turnstile || widgetId.current) return;
    const clearToken = () => {
      token.current = "";
    };
    widgetId.current = window.turnstile.render(widgetRef.current, {
      sitekey: TURNSTILE_SITEKEY,
      theme: "light",
      size: widgetRef.current.getBoundingClientRect().width >= 300 ? "flexible" : "compact",
      callback: (value) => {
        token.current = value;
      },
      "expired-callback": clearToken,
      "error-callback": clearToken,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "pending") return;
    if (!token.current) {
      setStatus("unchecked");
      return;
    }
    const data = new FormData(event.currentTarget);
    setStatus("pending");
    const saved = await subscribe({
      email: String(data.get("email") ?? "").trim(),
      honeypot: String(data.get("hp_trap") ?? ""),
      turnstileToken: token.current,
    });
    token.current = "";
    if (!saved && widgetId.current) window.turnstile?.reset(widgetId.current);
    setStatus(saved ? "success" : "error");
  }

  return (
    <div className="max-w-md">
      <div role="status" aria-live="polite" aria-atomic="true">
        {status === "success" && (
          <p className="font-display text-xl text-bottle">
            Thank you — you’re on the list. A letter will find you before long.
          </p>
        )}
        {status === "unchecked" && (
          <p className="mb-3 text-ink">
            Please complete the verification check, then try again. No check
            showing? Write to{" "}
            <MailLink subject="Letters from the desk" className={linkClass} />.
          </p>
        )}
        {status === "error" && (
          <p className="mb-3 text-ink">
            That didn’t go through, so you’re not on the list yet. Try again, or
            write to <MailLink subject="Letters from the desk" className={linkClass} />.
          </p>
        )}
      </div>
      {status !== "success" && (
        <form method="post" onSubmit={handleSubmit}>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onReady={renderTurnstile}
          />
          <input
            type="text"
            name="hp_trap"
            defaultValue="keep"
            data-1p-ignore=""
            data-lpignore="true"
            data-bwignore=""
            data-form-type="other"
            data-protonpass-ignore="true"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute h-0 w-0 opacity-0"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              name="email"
              type="email"
              required
              maxLength={254}
              placeholder="you@example.com"
              autoComplete="email"
              aria-describedby="newsletter-privacy"
              className="field h-12 min-w-0 px-4 text-base sm:flex-1"
            />
            <button
              type="submit"
              disabled={status === "pending"}
              className="h-12 shrink-0 bg-bottle px-6 font-mono text-xs uppercase tracking-[0.16em] text-paper transition-colors hover:bg-bottle-deep disabled:opacity-70"
            >
              {status === "pending" ? "Sending…" : "Subscribe"}
            </button>
          </div>
          <div ref={widgetRef} className="mt-3 min-h-[65px]" />
          <p id="newsletter-privacy" className="mt-3 text-sm text-ink-soft">
            Your email is used only to send you these letters, and kept until you
            come off the list. To come off, write to <MailLink subject="Take me off the list" className={linkClass} />.
          </p>
        </form>
      )}
    </div>
  );
}
