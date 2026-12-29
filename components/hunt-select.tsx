"use client";

import { useState, type ReactNode } from "react";
import { Select, SelectContent, SelectTrigger, SelectValue } from "./ui/select";

export function HuntSelect({ label, value, onChange, disabled, children }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <Select value={value} open={open} onOpenChange={setOpen} disabled={disabled} onValueChange={next => {
      // Closed-select typeahead must never publish a player's score.
      if (open && next !== value) onChange(next);
    }}>
      <SelectTrigger ref={setTrigger} aria-label={label} className="hunt-choice">
        <SelectValue />
      </SelectTrigger>
      <SelectContent container={trigger?.closest("dialog")} align="start">
        {children}
      </SelectContent>
    </Select>
  );
}
