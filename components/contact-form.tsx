"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import "./contact-form.css";

type Field = "name" | "email" | "message";
type FieldErrors = Partial<Record<Field, string>>;
type Status = "idle" | "submitting" | "sent" | "success" | "error";
type ChangeEvt = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
type BlurEvt = React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>;

const FIELDS: Field[] = ["name", "email", "message"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;
const SEAL_TIME_MS = 1600; // envelope: sheet slides in, flap closes, seal stamps
const FLY_TIME_MS = 1650; // door opens, envelope arrives, then confirmation appears
const DEFAULT_ERROR = "Message could not be sent. Please try again.";

function validateField(field: Field, rawValue: string): string | undefined {
  const value = rawValue.trim();
  switch (field) {
    case "name":
      if (!value) return "Please enter your name.";
      if (value.length < 2) return "Name looks too short.";
      return undefined;
    case "email":
      if (!value) return "Please enter your email.";
      if (!EMAIL_PATTERN.test(value))
        return "Please enter a valid email address.";
      return undefined;
    case "message":
      if (!value) return "Please write a message.";
      if (value.length < MESSAGE_MIN)
        return `Please add a little more detail (at least ${MESSAGE_MIN} characters).`;
      return undefined;
  }
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

type FloatingFieldProps = {
  name: Field;
  label: string;
  type?: string;
  autoComplete?: string;
  multiline?: boolean;
  error?: string;
  valid: boolean;
  disabled: boolean;
  counter?: string;
  onChange: (event: ChangeEvt) => void;
  onBlur: (event: BlurEvt) => void;
};

function FloatingField({
  name,
  label,
  type = "text",
  autoComplete,
  multiline,
  error,
  valid,
  disabled,
  counter,
  onChange,
  onBlur,
}: FloatingFieldProps) {
  const id = `contact-${name}`;
  const common = {
    id,
    name,
    placeholder: {
      name: "your name",
      email: "you@example.com",
      message: "the idea, the problem, the timeline...",
    }[name],
    disabled,
    autoComplete,
    onChange,
    onBlur,
    className: "field-control",
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };

  return (
    <div className="field-group">
      <div
        className="field"
        data-multiline={multiline ? "true" : undefined}
        data-valid={valid && !error ? "true" : undefined}
        data-invalid={error ? "true" : undefined}
      >
        <label htmlFor={id}>{label}</label>
        {multiline ? (
          <textarea {...common} rows={3} maxLength={MESSAGE_MAX} />
        ) : (
          <input
            {...common}
            type={type}
            inputMode={type === "email" ? "email" : undefined}
          />
        )}
        <Check className="field-check" aria-hidden="true" />
      </div>
      <div className="field-meta">
        {error ? (
          <span id={`${id}-error`} className="field-error">
            {error}
          </span>
        ) : (
          <span />
        )}
        {counter && (
          <span className="field-counter" aria-hidden="true">
            {counter}
          </span>
        )}
      </div>
    </div>
  );
}

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState(DEFAULT_ERROR);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [validMap, setValidMap] = useState<Record<Field, boolean>>({
    name: false,
    email: false,
    message: false,
  });
  const [messageLength, setMessageLength] = useState(0);
  const [receipt, setReceipt] = useState<{ to: string; at: string } | null>(
    null,
  );

  const formLayerRef = useRef<HTMLDivElement>(null);
  const successLayerRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const envelopeRef = useRef<SVGSVGElement>(null);
  const mailboxRef = useRef<SVGSVGElement>(null);

  const formspreeEndpoint = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT;
  const validCount = FIELDS.filter((f) => validMap[f]).length;
  const ready = validCount === FIELDS.length;
  const locked = status === "submitting" || status === "sent";
  const hasErrors = Object.values(fieldErrors).some(Boolean) || status === "error";

  // Take hidden layers out of the tab order and accessibility tree.
  useEffect(() => {
    if (formLayerRef.current)
      formLayerRef.current.inert = locked || status === "success";
    if (successLayerRef.current)
      successLayerRef.current.inert = status !== "success";
    if (status === "success") successHeadingRef.current?.focus();
  }, [status, locked]);

  useEffect(() => {
    if (!hasErrors) return;

    const dismiss = () => {
      setFieldErrors({});
      setStatus((current) => current === "error" ? "idle" : current);
    };
    let timer = window.setTimeout(dismiss, 10_000);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(dismiss, 10_000);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (formLayerRef.current?.contains(event.target as Node)) resetTimer();
      else dismiss();
    };
    const formLayer = formLayerRef.current;
    document.addEventListener("pointerdown", onPointerDown);
    formLayer?.addEventListener("input", resetTimer);
    formLayer?.addEventListener("keydown", resetTimer);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown);
      formLayer?.removeEventListener("input", resetTimer);
      formLayer?.removeEventListener("keydown", resetTimer);
    };
  }, [hasErrors]);

  const syncFromForm = (form: HTMLFormElement | null) => {
    if (!form) return;
    const data = new FormData(form);
    setValidMap({
      name: !validateField("name", String(data.get("name") ?? "")),
      email: !validateField("email", String(data.get("email") ?? "")),
      message: !validateField("message", String(data.get("message") ?? "")),
    });
    setMessageLength(String(data.get("message") ?? "").length);
  };

  const handleChange = (event: ChangeEvt) => {
    const field = event.currentTarget.name as Field;
    if (fieldErrors[field])
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (status === "error") setStatus("idle");
    syncFromForm(event.currentTarget.form);
  };

  // Validate on leave, but never scold someone for tabbing through an empty field.
  const handleBlur = (event: BlurEvt) => {
    if (!event.relatedTarget || !event.currentTarget.form?.contains(event.relatedTarget)) return;
    const field = event.currentTarget.name as Field;
    const value = event.currentTarget.value;
    if (!value.trim()) return;
    const error = validateField(field, value);
    setFieldErrors((prev) =>
      prev[field] === error ? prev : { ...prev, [field]: error },
    );
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    if (target instanceof HTMLTextAreaElement && event.shiftKey) return;

    const index = FIELDS.indexOf(target.name as Field);
    if (index < 0) return;
    event.preventDefault();
    if (index === FIELDS.length - 1) event.currentTarget.requestSubmit();
    else (event.currentTarget.elements.namedItem(FIELDS[index + 1]) as HTMLElement | null)?.focus();
  };

  const resetForm = (form: HTMLFormElement) => {
    form.reset();
    setFieldErrors({});
    setValidMap({ name: false, email: false, message: false });
    setMessageLength(0);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    const form = event.currentTarget;
    const formData = new FormData(form);

    const errors: FieldErrors = {};
    for (const field of FIELDS) {
      const error = validateField(field, String(formData.get(field) ?? ""));
      if (error) errors[field] = error;
    }
    setFieldErrors(errors);

    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      (form.elements.namedItem(firstInvalid) as HTMLElement | null)?.focus();
      return;
    }

    const stamp = () => ({
      to: String(formData.get("email") ?? "").trim(),
      at: new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
    });

    // Honeypot: look successful so bots don't retry.
    if (String(formData.get("_gotcha") ?? "").trim()) {
      setReceipt(stamp());
      setStatus("success");
      resetForm(form);
      return;
    }

    if (!formspreeEndpoint) {
      setErrorMessage("Formspree endpoint is missing.");
      setStatus("error");
      return;
    }

    setStatus("submitting");
    setErrorMessage(DEFAULT_ERROR);
    const startedAt = performance.now();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    try {
      const response = await fetch(formspreeEndpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      });

      if (!response.ok) {
        const responseData = (await response.json().catch(() => null)) as {
          errors?: Array<{ message?: string }>;
          error?: string;
        } | null;

        throw new Error(
          responseData?.errors
            ?.map((error) => error.message)
            .filter(Boolean)
            .join(" ") ||
            responseData?.error ||
            "Form submission failed.",
        );
      }

      if (!reduceMotion) {
        // Let the envelope finish sealing, then send it on its way.
        await wait(Math.max(0, SEAL_TIME_MS - (performance.now() - startedAt)));
        const envelope = envelopeRef.current;
        const mailbox = mailboxRef.current?.getBoundingClientRect();
        if (envelope && mailbox?.width && mailbox.height) {
          const start = envelope.getBoundingClientRect();
          envelope.style.setProperty("--fly-x", `${mailbox.left + mailbox.width * 112 / 260 - (start.left + start.width / 2)}px`);
          envelope.style.setProperty("--fly-y", `${mailbox.top + mailbox.height * 115 / 340 - (start.top + start.height / 2)}px`);
        } else {
          envelope?.style.removeProperty("--fly-x");
          envelope?.style.removeProperty("--fly-y");
        }
        setStatus("sent");
        await wait(FLY_TIME_MS);
      }

      setReceipt(stamp());
      setStatus("success");
      resetForm(form);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Form submission failed.",
      );
      setStatus("error");
    }
  };

  const fieldProps = (field: Field) => ({
    name: field,
    valid: validMap[field],
    error: fieldErrors[field],
    disabled: locked,
    onChange: handleChange,
    onBlur: handleBlur,
  });

  return (
    <div className="contact-scene" data-status={status}>
      <div className="contact-intro">
        <h2 id="contact-title">Let&apos;s get in touch.</h2>
        <p>Tell me what you&apos;re building, or share a technical challenge you&apos;d like to discuss.</p>
      </div>
      {/* ── Dispatch card ── */}
      <div
        className="dispatch-card reveal"
        style={
          {
            "--i": 2,
            "--progress": validCount / FIELDS.length,
          } as React.CSSProperties
        }
        data-ready={ready && status === "idle" ? "true" : undefined}
      >
        <div className="dispatch-progress" aria-hidden="true" />

        <div className="dispatch-stack">
          {/* Layer 1: the form */}
          <div
            className="dispatch-layer dispatch-form-layer"
            ref={formLayerRef}
          >
            <form
              onSubmit={handleSubmit}
              onKeyDown={handleKeyDown}
              noValidate
              aria-busy={locked}
            >
              <div aria-hidden="true" className="sr-only">
                <label>
                  Leave this field empty
                  <input
                    type="text"
                    name="_gotcha"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>
              </div>

              <FloatingField
                {...fieldProps("name")}
                label="Hi, I'm"
                autoComplete="name"
              />
              <FloatingField
                {...fieldProps("email")}
                label="Reply to me at"
                type="email"
                autoComplete="email"
              />
              <FloatingField
                {...fieldProps("message")}
                label="Here's what I'm working on"
                multiline
                counter={`${messageLength} / ${MESSAGE_MAX}`}
              />

              <div className="dispatch-actions">
                <button
                  type="submit"
                  className="dispatch-submit"
                  disabled={locked}
                >
                  <span>Send message</span>
                  <ArrowUpRight aria-hidden="true" />
                </button>
                <div aria-live="polite" className="dispatch-feedback">
                  {status === "error" && (
                    <p role="alert" className="dispatch-error">
                      {errorMessage}
                    </p>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* Layer 2: the envelope that carries the message away */}
          <div className="dispatch-layer dispatch-envelope" aria-hidden="true">
            <svg ref={envelopeRef} viewBox="0 0 320 240" fill="none" className="envelope-art">
              <ellipse
                cx="160"
                cy="226"
                rx="104"
                ry="7"
                fill="var(--foreground)"
                opacity=".08"
              />
              {/* back of the envelope */}
              <rect
                x="20"
                y="70"
                width="280"
                height="140"
                rx="14"
                fill="var(--color-panel-3)"
                stroke="var(--border-strong)"
                strokeWidth="2"
              />
              {/* open flap (behind the sheet) */}
              <path
                className="env-flap-open"
                d="M20 70H300L160 152Z"
                fill="var(--color-panel-2)"
                stroke="var(--border-strong)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* the sheet slides in */}
              <g className="env-sheet">
                <rect
                  x="44"
                  y="60"
                  width="232"
                  height="120"
                  rx="8"
                  fill="var(--color-field)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.5"
                />
                <path
                  d="M64 88h120M64 108h160M64 128h96"
                  stroke="var(--border-strong)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
              {/* front pocket */}
              <path
                d="M20 70L160 152L300 70V196a14 14 0 0 1-14 14H34a14 14 0 0 1-14-14Z"
                fill="var(--color-panel-3)"
                stroke="var(--border-strong)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* closed flap */}
              <path
                className="env-flap-closed"
                d="M20 70H300L160 152Z"
                fill="var(--color-panel-2)"
                stroke="var(--border-strong)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* seal */}
              <g className="env-seal">
                <circle cx="160" cy="152" r="20" fill="var(--primary)" />
                <path
                  d="M153 159l14-14m0 0h-9m9 0v9"
                  stroke="var(--c-on-primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>

          {/* Layer 3: delivery confirmation */}
          <div
            className="dispatch-layer dispatch-success"
            ref={successLayerRef}
            role="status"
          >
            <svg
              className="success-ring"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="ring"
                cx="32"
                cy="32"
                r="29"
                stroke="var(--primary)"
                strokeWidth="3"
              />
              <path
                className="tick"
                d="M20 33l8 8 16-17"
                stroke="var(--primary)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h3 ref={successHeadingRef} tabIndex={-1}>
              Message sent.
            </h3>
            <p>
              Thanks for reaching out. I’ll reply by email as soon as I can.
            </p>
            {receipt && (
              <dl className="success-receipt">
                <div>
                  <dt>Reply to</dt>
                  <dd>{receipt.to}</dd>
                </div>
                <div>
                  <dt>Sent at</dt>
                  <dd>{receipt.at}</dd>
                </div>
              </dl>
            )}
            <button
              type="button"
              className="success-again"
              onClick={() => setStatus("idle")}
            >
              Send another message
            </button>
          </div>
        </div>
      </div>
      <div className="mailbox-scene">
        <div className="contact-guidance">
          <h3>What to include</h3>
          <p>A little context helps me understand how I can help.</p>
          <ul>
            <li>What you&apos;re building</li>
            <li>The challenge you&apos;re facing</li>
            <li>Your timeline, if you have one</li>
          </ul>
        </div>
        <svg ref={mailboxRef} className="mailbox-art" viewBox="0 0 260 340" fill="none" aria-hidden="true">
          <ellipse cx="130" cy="322" rx="70" ry="8" fill="var(--foreground)" opacity=".08" />
          <path d="M120 168h20v150h-20z" fill="var(--color-panel-rule-2)" />
          <path d="M134 168h6v150h-6z" fill="var(--color-panel-rule)" />
          <path d="M66 100c0-30 20-52 46-52h76c26 0 44 22 44 50v66l-120 12-46-12V100Z" fill="var(--color-panel-2)" stroke="var(--border-strong)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M150 62h38c18 0 30 14 32 32" stroke="var(--border-strong)" strokeWidth="2" strokeLinecap="round" opacity=".6" />
          <path d="M66 100c0-28 20-52 46-52s46 24 46 52v64l-46 12-46-12V100Z" fill="var(--color-panel-3)" stroke="var(--border-strong)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M76 101c0-23 16-42 36-42s36 19 36 42v56l-36 9-36-9v-56Z" fill="var(--color-field)" />
          <g className="mailbox-door">
            <path d="M76 101c0-23 16-42 36-42s36 19 36 42v56l-36 9-36-9v-56Z" fill="var(--color-panel-3)" stroke="var(--border-strong)" strokeWidth="2" strokeLinejoin="round" />
            <rect x="104" y="80" width="16" height="5" rx="2.5" fill="var(--border-strong)" />
          </g>
          <g className="mailbox-flag">
            <path d="M190 128V76" stroke="var(--primary)" strokeWidth="5" strokeLinecap="round" />
            <path d="M192 74h26v18h-26z" fill="var(--primary)" />
            <circle cx="190" cy="128" r="5" fill="var(--primary)" />
          </g>
        </svg>
      </div>
    </div>
  );
}
