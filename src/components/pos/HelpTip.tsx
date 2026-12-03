"use client";

import { HelpCircle } from "lucide-react";
import { useId, useState } from "react";

export function HelpTip({ label, children }: { label: string; children: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return <>
    <button type="button" aria-label={label} aria-expanded={open} aria-controls={id} aria-describedby={open ? id : undefined}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setOpen((shown) => !shown);
      }}
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      className="inline-grid size-11 shrink-0 place-items-center rounded-full text-[#205747] hover:bg-[#edf4ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#205747]">
      <HelpCircle className="size-[18px]" aria-hidden="true" />
    </button>
    <span id={id} hidden={!open} role="status"
      className="pointer-events-none absolute left-0 top-full z-10 w-72 max-w-full rounded-xl border border-[#205747] bg-[#123d35] p-3 text-sm leading-relaxed text-white shadow-lg">
      {children}
    </span>
  </>;
}
