"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

type Field = "name" | "email" | "message";
type FieldErrors = Partial<Record<Field, string>>;

const FIELDS: Field[] = ["name", "email", "message"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateField(field: Field, rawValue: string): string | undefined {
  const value = rawValue.trim();
  switch (field) {
    case "name":
      if (!value) return "Please enter your name.";
      if (value.length < 2) return "Name looks too short.";
      return undefined;
    case "email":
      if (!value) return "Please enter your email.";
      if (!EMAIL_PATTERN.test(value)) return "Please enter a valid email address.";
      return undefined;
    case "message":
      if (!value) return "Please write a message.";
      if (value.length < 10) return "Please add a little more detail (at least 10 characters).";
      return undefined;
  }
}

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("Message could not be sent. Please try again.");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const formspreeEndpoint = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT;

  useEffect(() => {
    if (status !== "success" && status !== "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setStatus("idle");
    }, status === "success" ? 2500 : 5000);

    return () => window.clearTimeout(timeoutId);
  }, [status]);

  // Field errors clear themselves 5 seconds after they appear.
  useEffect(() => {
    if (!Object.values(fieldErrors).some(Boolean)) return;
    const timeoutId = window.setTimeout(() => setFieldErrors({}), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [fieldErrors]);

  // Errors only appear after pressing "Send message". As soon as the user
  // starts typing in a field again, that field's error goes away.
  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = event.currentTarget.name as Field;
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    // Client-side validation with inline messages.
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

    // Honeypot: real people never see or fill this field, bots usually do.
    if (String(formData.get("_gotcha") ?? "").trim()) {
      setStatus("success");
      form.reset();
      return;
    }

    if (!formspreeEndpoint) {
      setErrorMessage("Formspree endpoint is missing.");
      setStatus("error");
      return;
    }

    setStatus("submitting");
    setErrorMessage("Message could not be sent. Please try again.");

    try {
      const response = await fetch(formspreeEndpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        body: formData,
      });

      if (!response.ok) {
        const responseData = (await response.json().catch(() => null)) as
          | { errors?: Array<{ message?: string }>; error?: string }
          | null;

        const apiError =
          responseData?.errors?.map((error) => error.message).filter(Boolean).join(" ") ||
          responseData?.error ||
          "Form submission failed.";

        throw new Error(apiError);
      }

      setStatus("success");
      setErrorMessage("Message could not be sent. Please try again.");
      setFieldErrors({});
      form.reset();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Form submission failed.");
      setStatus("error");
    }
  };

  const fieldClass = (field: Field) =>
    `w-full rounded-2xl bg-background/68 px-4 text-sm font-serif outline-none ring-1 transition-shadow focus:ring-offset-0 placeholder:text-muted-foreground/60 ${
      fieldErrors[field]
        ? "ring-red-500/70 focus:ring-2 focus:ring-red-500/40"
        : "ring-border/55 focus:ring-2 focus:ring-primary/18"
    }`;

  const errorText = (field: Field) =>
    fieldErrors[field] ? (
      <span id={`${field}-error`} className="mt-1.5 block text-xs text-red-600 font-serif animate-fade-in-up dark:text-red-400">
        {fieldErrors[field]}
      </span>
    ) : null;

  const fieldProps = (field: Field) => ({
    name: field,
    onChange: handleChange,
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      {/* Honeypot field for Formspree spam filtering; hidden from people and screen readers */}
      <div aria-hidden="true" className="hidden">
        <label>
          Leave this field empty
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block font-mono-custom text-xs text-muted-foreground">Name</span>
          <input
            {...fieldProps("name")}
            autoComplete="name"
            className={`h-12 ${fieldClass("name")}`}
            placeholder="Your name"
          />
          {errorText("name")}
        </label>
        <label className="block">
          <span className="mb-2 block font-mono-custom text-xs text-muted-foreground">Email</span>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            className={`h-12 ${fieldClass("email")}`}
            placeholder="you@example.com"
          />
          {errorText("email")}
        </label>
      </div>

      <label className="block">
        <span className="mb-2 block font-mono-custom text-xs text-muted-foreground">Message</span>
        <textarea
          {...fieldProps("message")}
          rows={5}
          className={`resize-none py-3 ${fieldClass("message")}`}
          placeholder="Tell me about your project, systems challenge, or collaboration idea."
        />
        {errorText("message")}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={status === "submitting"}
          className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-display font-semibold text-primary-foreground transition-[translate,box-shadow,opacity] duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30 disabled:pointer-events-none disabled:opacity-70"
        >
          {status === "submitting" ? "Sending..." : "Send message"}
          <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
        <div aria-live="polite">
          {status === "success" && (
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm shadow-emerald-500/10 animate-fade-in-up dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Message sent successfully.
            </p>
          )}
          {status === "error" && (
            <p role="alert" className="text-xs text-red-600 font-serif animate-fade-in-up dark:text-red-400">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
