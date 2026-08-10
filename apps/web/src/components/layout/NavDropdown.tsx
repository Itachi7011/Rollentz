"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

interface NavDropdownProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export function NavDropdown({ label, children, className }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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
    <div ref={rootRef} className={`rollentz-nav-dropdown relative ${className ?? ""}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rollentz-nav-dropdown-trigger flex items-center gap-1 rounded-[8px] px-3 py-2 text-sm text-text-muted transition-colors duration-150 hover:bg-surface-alt hover:text-text"
      >
        {label}
        <ChevronDown size={14} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="rollentz-nav-dropdown-panel absolute left-0 top-[calc(100%+8px)] z-50 min-w-[220px] animate-[rollentz-dropdown-in_0.16s_ease] rounded-rlz border border-border bg-surface p-2 shadow-xl"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

interface NavDropdownItemProps {
  href: string;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export function NavDropdownItem({ href, icon, title, description, onClick }: NavDropdownItemProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="rollentz-nav-dropdown-item flex items-start gap-3 rounded-[8px] px-3 py-2 text-sm text-text transition-colors duration-150 hover:bg-surface-alt"
    >
      {icon && <span className="mt-0.5 text-text-muted">{icon}</span>}
      <span>
        <span className="block font-medium">{title}</span>
        {description && <span className="block text-xs text-text-muted">{description}</span>}
      </span>
    </a>
  );
}

/** A dropdown-within-a-dropdown — opens a flyout to the side on hover/click. */
export function NavDropdownSubmenu({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={rootRef}
      className="rollentz-nav-dropdown-submenu relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="rollentz-nav-dropdown-item flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-sm text-text transition-colors duration-150 hover:bg-surface-alt"
      >
        {label}
        <ChevronDown size={13} className="-rotate-90" />
      </button>

      {open && (
        <div
          role="menu"
          className="rollentz-nav-dropdown-submenu-panel absolute left-[calc(100%+6px)] top-0 z-50 min-w-[200px] rounded-rlz border border-border bg-surface p-2 shadow-xl"
        >
          {children}
        </div>
      )}
    </div>
  );
}
