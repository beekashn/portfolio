"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

// Only the short prompt travels between the form and Ping in the header.
const ContactGuide = createContext<[string, (line: string) => void]>(["", () => {}]);

export function ContactGuideProvider({ children }: { children: ReactNode }) {
  const prompt = useState("");
  return <ContactGuide value={prompt}>{children}</ContactGuide>;
}

export function useContactGuide() {
  return useContext(ContactGuide);
}

