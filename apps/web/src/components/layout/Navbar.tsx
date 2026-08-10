"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Flag,
  GitBranch,
  Users,
  FlaskConical,
  BookOpen,
  FileText,
  Activity,
  Menu,
  X,
  LogIn,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { RolloutMark } from "@/components/RolloutMark";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { NavDropdown, NavDropdownItem, NavDropdownSubmenu } from "./NavDropdown";
import { showAdminRestrictedWarning } from "@/lib/alerts";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  async function handleAdminClick(e: React.MouseEvent, destination: string) {
    e.preventDefault();
    const result = await showAdminRestrictedWarning();
    if (result.isConfirmed) {
      router.push(destination);
    }
  }

  return (
    <header className="rollentz-navbar sticky top-0 z-50 border-b border-border bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="rollentz-navbar-logo flex items-center gap-2 shrink-0">
          <RolloutMark size={26} />
          <span className="font-display text-lg font-semibold text-text">Rollentz</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          <NavDropdown label="Product">
            <NavDropdownItem
              href="/#feature-flags"
              icon={<Flag size={16} />}
              title="Feature Flags"
              description="Toggle features without a deploy"
            />
            <NavDropdownItem
              href="/#gradual-rollouts"
              icon={<GitBranch size={16} />}
              title="Gradual Rollouts"
              description="Ship to 1% before 100%"
            />
            <NavDropdownItem
              href="/#segmentation"
              icon={<Users size={16} />}
              title="Segmentation"
              description="Target the exact users who matter"
            />
            <NavDropdownItem
              href="/#experiments"
              icon={<FlaskConical size={16} />}
              title="A/B Experiments"
              description="Measure impact, not guesses"
            />
            <NavDropdownSubmenu label="Resources">
              <NavDropdownItem href="/docs" icon={<BookOpen size={16} />} title="Documentation" />
              <NavDropdownItem href="/docs/changelog" icon={<FileText size={16} />} title="Changelog" />
              <NavDropdownItem href="/docs/status" icon={<Activity size={16} />} title="System Status" />
            </NavDropdownSubmenu>
          </NavDropdown>

          <Link
            href="/pricing"
            className="rounded-[8px] px-3 py-2 text-sm text-text-muted transition-colors duration-150 hover:bg-surface-alt hover:text-text"
          >
            Pricing
          </Link>
          <Link
            href="/docs"
            className="rounded-[8px] px-3 py-2 text-sm text-text-muted transition-colors duration-150 hover:bg-surface-alt hover:text-text"
          >
            Docs
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeSwitcher />

          <NavDropdown label="Account" className="ml-1">
            <NavDropdownItem href="/login" icon={<LogIn size={16} />} title="Log in" />
            <NavDropdownItem href="/signup" icon={<UserPlus size={16} />} title="Sign up" />
          </NavDropdown>

          <NavDropdown label="Admin">
            <NavDropdownItem
              href="/admin/login"
              icon={<ShieldCheck size={16} />}
              title="Admin sign in"
              onClick={(e) => handleAdminClick(e, "/admin/login")}
            />
            <NavDropdownItem
              href="/admin/signup"
              icon={<ShieldAlert size={16} />}
              title="Admin sign up"
              onClick={(e) => handleAdminClick(e, "/admin/signup")}
            />
          </NavDropdown>
        </div>

        <button
          type="button"
          className="rollentz-navbar-burger flex items-center justify-center rounded-[8px] p-2 text-text md:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="rollentz-navbar-mobile-panel border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            <span className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-text-muted">Product</span>
            <Link href="/#feature-flags" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Feature Flags</Link>
            <Link href="/#gradual-rollouts" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Gradual Rollouts</Link>
            <Link href="/#segmentation" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Segmentation</Link>
            <Link href="/#experiments" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">A/B Experiments</Link>
            <Link href="/pricing" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Pricing</Link>
            <Link href="/docs" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Docs</Link>

            <span className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wide text-text-muted">Account</span>
            <Link href="/login" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Log in</Link>
            <Link href="/signup" className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt">Sign up</Link>
            <a
              href="/admin/login"
              onClick={(e) => handleAdminClick(e, "/admin/login")}
              className="rounded-[8px] px-3 py-2 text-sm hover:bg-surface-alt"
            >
              Admin sign in
            </a>

            <div className="mt-3 px-3">
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
