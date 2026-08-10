"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { RolloutMark } from "@/components/RolloutMark";

export interface FabAction {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

interface FloatingActionButtonProps {
  actions: FabAction[];
}

export function FloatingActionButton({ actions }: FloatingActionButtonProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={rootRef} className="rollentz-fab fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="rollentz-fab-actions flex flex-col items-end gap-2">
          {actions.map((action, i) => (
            <button
              key={action.label}
              type="button"
              onClick={() => {
                action.onClick();
                setOpen(false);
              }}
              style={{ animationDelay: `${i * 30}ms` }}
              className="rollentz-fab-action flex animate-[rollentz-fade-in_0.18s_ease_backwards] items-center gap-2.5 rounded-full border border-border bg-surface py-2 pl-4 pr-3 text-sm font-medium text-text shadow-lg transition-transform duration-150 hover:scale-[1.03]"
            >
              {action.label}
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-alt text-primary">
                {action.icon}
              </span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close quick actions" : "Open quick actions"}
        aria-expanded={open}
        className="rollentz-fab-toggle relative flex h-14 w-14 items-center justify-center rounded-full border border-border bg-surface shadow-xl transition-transform duration-300 hover:scale-105"
      >
        <span
          className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${
            open ? "rotate-90 opacity-0 scale-75" : "rotate-0 opacity-100 scale-100"
          }`}
        >
          <RolloutMark size={30} percentage={65} />
        </span>
        <span
          className={`absolute inset-0 flex items-center justify-center text-text transition-all duration-300 ${
            open ? "rotate-0 opacity-100 scale-100" : "-rotate-90 opacity-0 scale-75"
          }`}
        >
          <X size={22} />
        </span>
      </button>
    </div>
  );
}
