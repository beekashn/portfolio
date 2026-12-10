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

  useEffect(() => {
    if (!Object.values(fieldErrors).some(Boolean)) return;
    const timeoutId = window.setTimeout(() => setFieldErrors({}), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [fieldErrors]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = event.currentTarget.name as Field;
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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

  const errorText = (field: Field) =>
    fieldErrors[field] ? (
      <span id={`${field}-error`} className="motion-safe:animate-appear mt-2 block text-sm text-destructive">
        {fieldErrors[field]}
      </span>
    ) : null;

  const fieldProps = (field: Field) => ({
    name: field,
    onChange: handleChange,
    className: "block min-h-12 w-full rounded-md border border-input bg-background px-4 py-3 font-(family-name:--font-body) text-base leading-normal text-foreground outline-2 outline-offset-1 outline-transparent transition-colors placeholder:text-muted-foreground hover:border-foreground focus-visible:outline-ring aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-55",
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  return (
    <form className="mt-10 grid gap-6" onSubmit={handleSubmit} noValidate>
      <div aria-hidden="true" className="sr-only">
        <label>
          Leave this field empty
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 min-[40.001rem]:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-2 block font-(family-name:--font-display) text-sm leading-[1.3] font-medium text-subtle">Name</span>
          <input {...fieldProps("name")} autoComplete="name" placeholder="Your name" />
          {errorText("name")}
        </label>
        <label className="block min-w-0">
          <span className="mb-2 block font-(family-name:--font-display) text-sm leading-[1.3] font-medium text-subtle">Email</span>
          <input {...fieldProps("email")} type="email" autoComplete="email" placeholder="you@example.com" />
          {errorText("email")}
        </label>
      </div>

      <label className="block min-w-0">
        <span className="mb-2 block font-(family-name:--font-display) text-sm leading-[1.3] font-medium text-subtle">Message</span>
        <textarea
          {...fieldProps("message")}
          className={`${fieldProps("message").className} min-h-36 resize-y`}
          rows={5}
          placeholder="Tell me about your project, systems challenge, or collaboration idea."
        />
        {errorText("message")}
      </label>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <button
          type="submit"
          disabled={status === "submitting"}
          aria-busy={status === "submitting"}
          className="inline-flex min-h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border px-6 font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground border-primary"
        >
          {status === "submitting" ? "Sending..." : "Send message"}
          <Send aria-hidden="true" />
        </button>
        <div aria-live="polite">
          {status === "success" && (
            <p className="motion-safe:animate-appear inline-flex items-center gap-2 text-sm font-medium text-system [&_svg]:size-4 [&_svg]:shrink-0">
              <CheckCircle2 aria-hidden="true" />
              Message sent successfully.
            </p>
          )}
          {status === "error" && (
            <p role="alert" className="motion-safe:animate-appear text-sm text-destructive">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
