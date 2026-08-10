"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronUp, ChevronDown, ArrowUp, Github, Twitter, Linkedin } from "lucide-react";
import { RolloutMark } from "@/components/RolloutMark";

const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Feature Flags", href: "/#feature-flags" },
      { label: "Gradual Rollouts", href: "/#gradual-rollouts" },
      { label: "Segmentation", href: "/#segmentation" },
      { label: "A/B Experiments", href: "/#experiments" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Changelog", href: "/docs/changelog" },
      { label: "System Status", href: "/docs/status" },
      { label: "API Reference", href: "/docs/api" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "/legal/privacy" },
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Security", href: "/legal/security" },
    ],
  },
];

export function Footer() {
  const [expanded, setExpanded] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setShowScrollTop(window.scrollY > 480);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <footer className="rollentz-footer border-t border-border bg-surface-alt">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="rollentz-footer-toggle flex w-full items-center justify-center gap-1.5 rounded-[8px] py-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
          >
            {expanded ? "Collapse footer" : "Expand footer"}
            {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>

        {expanded && (
          <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-8 border-t border-border pt-10 sm:grid-cols-3 lg:grid-cols-5">
              <div className="col-span-2 lg:col-span-1">
                <div className="flex items-center gap-2">
                  <RolloutMark size={24} />
                  <span className="font-display text-base font-semibold text-text">Rollentz</span>
                </div>
                <p className="mt-3 max-w-[220px] text-sm text-text-muted">
                  Feature flag and gradual rollout infrastructure for teams that ship often.
                </p>
                <div className="mt-4 flex gap-3 text-text-muted">
                  <a href="https://github.com" aria-label="Rollentz on GitHub" className="hover:text-text">
                    <Github size={18} />
                  </a>
                  <a href="https://twitter.com" aria-label="Rollentz on Twitter" className="hover:text-text">
                    <Twitter size={18} />
                  </a>
                  <a href="https://linkedin.com" aria-label="Rollentz on LinkedIn" className="hover:text-text">
                    <Linkedin size={18} />
                  </a>
                </div>
              </div>

              {FOOTER_COLUMNS.map((column) => (
                <div key={column.heading}>
                  <h3 className="font-display text-sm font-semibold text-text">{column.heading}</h3>
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <Link href={link.href} className="text-sm text-text-muted transition-colors hover:text-text">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-text-muted sm:flex-row">
              <span>© {new Date().getFullYear()} Rollentz. All rights reserved.</span>
              <span className="font-mono">Built for teams that ship often.</span>
            </div>
          </div>
        )}
      </footer>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="rollentz-scroll-top fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow-lg transition-transform duration-200 hover:scale-105"
        >
          <ArrowUp size={18} />
        </button>
      )}
    </>
  );
}
