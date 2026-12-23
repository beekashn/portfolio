"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { PingLine } from "./ping-line";

// Only the short prompt travels between the form and Ping in the header.
const ContactGuide = createContext<[string, (line: string) => void]>(["", () => {}]);

export function ContactGuideProvider({ children }: { children: ReactNode }) {
  const prompt = useState("");
  return <ContactGuide value={prompt}>{children}</ContactGuide>;
}

export function useContactGuide() {
  return useContext(ContactGuide);
}

const greetings = [
  "Connection established.",
  "Got an idea for Bikash?",
  "Tap the plane to send a note.",
  "A quick hello works too!",
  "Prefer email? Copy it below.",
];

export function ContactGreeting() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (index === greetings.length - 1) return;
    const timer = window.setTimeout(() => setIndex(index + 1), 5500);
    return () => window.clearTimeout(timer);
  }, [index]);
  return <PingLine>{greetings[index]}</PingLine>;
}
