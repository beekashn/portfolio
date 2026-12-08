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

  const errorText = (field: Field) =>
    fieldErrors[field] ? (
      <span id={`${field}-error`} className="field__error appear">
        {fieldErrors[field]}
      </span>
    ) : null;

  const fieldProps = (field: Field) => ({
    name: field,
    onChange: handleChange,
    className: "field__input",
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {/* Honeypot field for Formspree spam filtering; hidden from people and screen readers */}
      <div aria-hidden="true" className="honeypot">
        <label>
          Leave this field empty
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="form__pair">
        <label className="field">
          <span className="field__label">Name</span>
          <input {...fieldProps("name")} autoComplete="name" placeholder="Your name" />
          {errorText("name")}
        </label>
        <label className="field">
          <span className="field__label">Email</span>
          <input {...fieldProps("email")} type="email" autoComplete="email" placeholder="you@example.com" />
          {errorText("email")}
        </label>
      </div>

      <label className="field">
        <span className="field__label">Message</span>
        <textarea
          {...fieldProps("message")}
          rows={5}
          placeholder="Tell me about your project, systems challenge, or collaboration idea."
        />
        {errorText("message")}
      </label>

      <div className="form__foot">
        <button
          type="submit"
          disabled={status === "submitting"}
          aria-busy={status === "submitting"}
          className="key key--primary"
        >
          {status === "submitting" ? "Sending..." : "Send message"}
          <Send aria-hidden="true" />
        </button>
        <div aria-live="polite">
          {status === "success" && (
            <p className="form__status form__status--ok appear">
              <CheckCircle2 aria-hidden="true" />
              Message sent successfully.
            </p>
          )}
          {status === "error" && (
            <p role="alert" className="form__status form__status--error appear">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
