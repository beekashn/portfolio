"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { ArrowUpRight, CircleCheck, Undo2 } from "lucide-react";
import { notifyPing } from "@/lib/ping";
import { ContactEmail } from "./contact-email";
import { useContactGuide } from "./contact-guide";
import { ContactPaper, type PaperPhase } from "./contact-paper";

type Field = "name" | "email" | "message";
type FieldErrors = Partial<Record<Field, string>>;
type Status = PaperPhase | "submitting" | "error";
type ChangeEvt = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
type BlurEvt = React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>;

const FIELDS: Field[] = ["name", "email", "message"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;
const DEFAULT_ERROR = "Message could not be sent. Please try again.";

const prompts: Record<Exclude<Status, "writing">, string> = {
  plane: "",
  opening: "Unfolding your letter…",
  closing: "Folding it back up!",
  submitting: "Sending your note…",
  delivering: "Your note is on its way…",
  success: "Your note made it to Bikash!",
  error: "Couldn’t send. Try again?",
};

function writingPrompt(input: Pick<HTMLInputElement, "name" | "value">) {
  const length = input.value.trim().length;
  if (input.name === "name") return length < 2 ? "Who’s the note from?" : "Nice to meet you!";
  if (input.name === "email") {
    return EMAIL_PATTERN.test(input.value.trim()) ? "Reply address ready!" : "Where can Bikash reply?";
  }
  if (!length) return "What are you working on?";
  if (length < MESSAGE_MIN) return `Keep going! Aim for ${MESSAGE_MIN}+ characters.`;
  if (input.value.length >= MESSAGE_MAX - 50) return "Almost out of room!";
  if (length < 60) return "What would you like help with?";
  return "Ready when you are!";
}

if (process.env.NODE_ENV === "development") {
  const prompt = (length: number) => writingPrompt({ name: "message", value: "a".repeat(length) });
  console.assert(prompt(0) !== prompt(1) && prompt(MESSAGE_MIN) !== prompt(MESSAGE_MIN - 1)
    && prompt(60) !== prompt(MESSAGE_MAX), "Ping should react to message progress.");
}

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

type ContactFieldProps = {
  name: Field;
  label: string;
  type?: string;
  autoComplete?: string;
  multiline?: boolean;
  error?: string;
  placeholder: string;
  disabled: boolean;
  counter?: Ref<HTMLOutputElement>;
  onChange: (event: ChangeEvt) => void;
  onBlur: (event: BlurEvt) => void;
};

function ContactField({
  name,
  label,
  type = "text",
  autoComplete,
  multiline,
  error,
  placeholder,
  disabled,
  counter,
  onChange,
  onBlur,
}: ContactFieldProps) {
  const id = `contact-${name}`;
  const common = {
    id,
    name,
    placeholder,
    required: true,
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
      <div className="field" data-invalid={error ? "true" : undefined}>
        <label htmlFor={id}>{label}</label>
        {multiline ? (
          <div className="contact-lines">
            <textarea {...common} rows={1} maxLength={MESSAGE_MAX} />
          </div>
        ) : (
          <input
            {...common}
            type={type}
            inputMode={type === "email" ? "email" : undefined}
          />
        )}
        {counter && (
          <span className="field-counter" aria-hidden="true">
            <output ref={counter} htmlFor={id}>0</output> / {MESSAGE_MAX}
          </span>
        )}
      </div>
      {error && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  );
}

export function ContactForm({ email }: { email: string }) {
  const [status, setStatus] = useState<Status>("plane");
  const [, setPrompt] = useContactGuide();
  const [writingTip, setWritingTip] = useState("");
  const [errorMessage, setErrorMessage] = useState(DEFAULT_ERROR);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const messageLength = useRef<HTMLOutputElement>(null);
  const [receipt, setReceipt] = useState<{ to: string; at: string } | null>(
    null,
  );

  const toggleRef = useRef<HTMLButtonElement>(null);
  const previous = useRef(status);
  const formRef = useRef<HTMLFormElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const celebrateOnSuccess = useRef(false);
  const formspreeEndpoint = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT;
  const phase = status === "error" || status === "submitting" ? "writing" : status;
  const writing = phase === "writing";
  const locked = status === "submitting" || phase === "delivering";
  const busy = locked || phase === "opening" || phase === "closing";
  const hasErrors = Object.values(fieldErrors).some(Boolean) || status === "error";

  const focusName = () => formRef.current?.querySelector<HTMLInputElement>("#contact-name")?.focus();

  useEffect(() => {
    if (status !== "writing") return setPrompt(prompts[status]);
    const invalid = FIELDS.find(field => fieldErrors[field]);
    setPrompt(invalid ? `Check the ${invalid} field.` : writingTip);
  }, [fieldErrors, setPrompt, status, writingTip]);

  useEffect(() => {
    const form = formRef.current;
    const lines = form?.querySelector(".contact-lines");
    if (!writing || !form || !lines) return;

    // The paper tilt only needs updating when the message gains or loses a line.
    const observer = new ResizeObserver(([entry]) => {
      form.style.setProperty("--message-height", `${entry.contentRect.height}px`);
    });
    observer.observe(lines);
    return () => observer.disconnect();
  }, [writing]);

  useEffect(() => {
    const from = previous.current;
    previous.current = status;
    if (status === "writing" && (from === "opening" || from === "success")) {
      focusName();
    }
    if (status === "plane" && from === "closing") toggleRef.current?.focus({ preventScroll: true });
    if (status === "success") {
      formRef.current?.reset();
      formRef.current?.querySelector(".contact-lines")?.removeAttribute("data-message");
      formRef.current?.style.removeProperty("--message-height");
      successHeadingRef.current?.focus({ preventScroll: true });
      if (celebrateOnSuccess.current) {
        celebrateOnSuccess.current = false;
        notifyPing("contact");
      }
    }
  }, [status]);

  useEffect(() => {
    if (!hasErrors) return;

    const dismiss = () => {
      setFieldErrors({});
      setStatus((current) => current === "error" ? "writing" : current);
    };
    let timer = window.setTimeout(dismiss, 10_000);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(dismiss, 10_000);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (formRef.current?.contains(event.target as Node)) resetTimer();
      else dismiss();
    };
    const form = formRef.current;
    document.addEventListener("pointerdown", onPointerDown);
    form?.addEventListener("input", resetTimer);
    form?.addEventListener("keydown", resetTimer);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown);
      form?.removeEventListener("input", resetTimer);
      form?.removeEventListener("keydown", resetTimer);
    };
  }, [hasErrors]);

  const handleChange = (event: ChangeEvt) => {
    setWritingTip(writingPrompt(event.currentTarget));
    const field = event.currentTarget.name as Field;
    if (fieldErrors[field])
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (status === "error") setStatus("writing");
    if (event.currentTarget instanceof HTMLTextAreaElement) {
      const input = event.currentTarget;
      if (messageLength.current) messageLength.current.value = String(input.value.length);
      if (!CSS.supports("field-sizing", "content")) {
        input.parentElement?.setAttribute("data-message", input.value);
      }
    }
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
    if (target instanceof HTMLTextAreaElement && !event.ctrlKey && !event.metaKey) return;

    const index = FIELDS.indexOf(target.name as Field);
    if (index < 0) return;
    event.preventDefault();
    if (index === FIELDS.length - 1) event.currentTarget.requestSubmit();
    else (event.currentTarget.elements.namedItem(FIELDS[index + 1]) as HTMLElement | null)?.focus();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!writing || locked) return;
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
      setStatus("delivering");
      return;
    }

    if (!formspreeEndpoint) {
      setErrorMessage("Formspree endpoint is missing.");
      setStatus("error");
      return;
    }

    setStatus("submitting");
    setErrorMessage(DEFAULT_ERROR);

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

      celebrateOnSuccess.current = true;
      setReceipt(stamp());
      setStatus("delivering");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Form submission failed.",
      );
      setStatus("error");
    }
  };

  const fieldProps = (field: Field) => ({
    name: field,
    error: fieldErrors[field],
    disabled: locked,
    onChange: handleChange,
    onBlur: handleBlur,
  });

  const toggle = () => {
    if (busy) return;
    if (phase === "success") {
      setReceipt(null);
      setStatus("writing");
    } else {
      if (!writing) formRef.current?.scrollIntoView({ block: "nearest" });
      setStatus(writing ? "closing" : "opening");
    }
  };

  return (
    <div
      className="contact-layout"
      data-reveal
      onKeyDown={(event) => {
        if (event.key === "Escape" && writing && !event.nativeEvent.isComposing) toggle();
      }}
    >
      <div className="contact-intro">
        <h2 id="contact-title">
          Let’s work <em>together<span className="text-signal">.</span></em>
        </h2>
        <p>Tell me what you’re working on.</p>
        <button
          ref={toggleRef}
          type="button"
          className="contact-submit"
          aria-controls="contact-letter"
          aria-expanded={writing}
          disabled={busy}
          onClick={writing ? focusName : toggle}
        >
          Write to me <ArrowUpRight aria-hidden="true" />
        </button>
        <ContactEmail email={email} />
      </div>
      <ContactPaper phase={phase} onFinish={setStatus} onOpen={toggle}>
        <form
          id="contact-letter"
          className="contact-note"
          ref={formRef}
          inert={!writing}
          onSubmit={handleSubmit}
          onFocus={event => {
            const input = event.target;
            if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
              setWritingTip(writingPrompt(input));
            }
          }}
          onKeyDown={handleKeyDown}
          noValidate
          aria-label="Send a message to Bikash"
          aria-busy={locked}
        >
          <span className="contact-stationery" aria-hidden="true"><span /></span>
          <div className="contact-recipient">
            <span>To</span> Bikash Basaula <small>Pokhara, NP</small>
          </div>
          <label aria-hidden="true" className="sr-only">
            Leave this field empty
            <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
          </label>
          <div className="contact-sender">
            <ContactField
              {...fieldProps("name")}
              label="Name"
              placeholder="Your name"
              autoComplete="name"
            />
            <ContactField
              {...fieldProps("email")}
              label="Email"
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
            />
          </div>
          <ContactField
            {...fieldProps("message")}
            label="Message"
            placeholder="Tell me what you’re working on…"
            multiline
            counter={messageLength}
          />
          <div className="letter-actions">
            <button type="submit" className="contact-submit" disabled={locked}>
              {locked ? "Sending…" : "Send message"}
              <ArrowUpRight aria-hidden="true" />
            </button>
            <button type="button" className="letter-link" disabled={locked} onClick={toggle}>
              <Undo2 aria-hidden="true" /> Fold back
            </button>
          </div>
          {status === "error" && <p role="alert">{errorMessage}</p>}
        </form>
        {phase === "success" && receipt && (
          <div className="contact-success">
            <p className="contact-sent"><CircleCheck aria-hidden="true" /> Sent at {receipt.at}</p>
            <h3 ref={successHeadingRef} tabIndex={-1}>
              Message sent<span>.</span>
            </h3>
            <p>Thanks for reaching out. I’ll reply by email as soon as I can.</p>
            <p className="contact-reply"><span>Reply to</span> {receipt.to}</p>
            <button type="button" className="letter-link" onClick={toggle}>
              Send another message <ArrowUpRight aria-hidden="true" />
            </button>
          </div>
        )}
      </ContactPaper>
    </div>
  );
}
