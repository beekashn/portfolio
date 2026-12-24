"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { notifyPing } from "@/lib/ping";

export function ContactEmail({ email }: { email: string }) {
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 2500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setFeedback("Copied");
      notifyPing("email-copied");
    } catch {
      setFeedback("Select the address to copy it.");
    }
  }

  return (
    <div className="contact-email">
      <a href={`mailto:${email}`} onCopy={event => {
        if (event.isTrusted && !event.defaultPrevented && window.getSelection()?.toString().trim() === email) {
          notifyPing("email-copied");
        }
      }}>{email}</a>
      <button type="button" onClick={copyEmail} aria-label="Copy email address">
        {feedback === "Copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
      <span role="status">{feedback}</span>
    </div>
  );
}
