import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { DEFAULT_PLAN_LIMITS } from "@rollentz/shared";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple, usage-based pricing for teams of every size — start free, upgrade as you grow.",
};

const PLAN_DISPLAY = [
  { tier: "FREE" as const, name: "Free", priceLabel: "$0", tagline: "Try it out on a real project" },
  { tier: "STARTER" as const, name: "Starter", priceLabel: "$29/mo", tagline: "For small teams shipping regularly" },
  { tier: "PRO" as const, name: "Pro", priceLabel: "$99/mo", tagline: "For teams running experiments at scale" },
  { tier: "ENTERPRISE" as const, name: "Enterprise", priceLabel: "Talk to us", tagline: "Custom limits, SSO, and support" },
];

export default function PricingPage() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="font-display text-4xl font-semibold text-text">Pricing that scales with your rollout</h1>
        <p className="mt-4 text-text-muted">
          Every plan includes flags, targeting rules, and segments. Higher tiers unlock more projects, seats, and
          monthly evaluations.
        </p>
      </div>

      <div className="mx-auto mt-14 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PLAN_DISPLAY.map((plan) => {
          const limits = DEFAULT_PLAN_LIMITS[plan.tier];
          const featured = plan.tier === "PRO";
          return (
            <div
              key={plan.tier}
              className={`flex flex-col rounded-rlz border p-6 ${
                featured ? "border-primary bg-surface shadow-lg" : "border-border bg-surface"
              }`}
            >
              {featured && (
                <span className="mb-3 inline-block w-fit rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              )}
              <h2 className="font-display text-lg font-semibold text-text">{plan.name}</h2>
              <p className="mt-1 text-sm text-text-muted">{plan.tagline}</p>
              <div className="mt-4 font-mono text-2xl font-semibold text-text">{plan.priceLabel}</div>

              <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm text-text-muted">
                <li className="flex items-center gap-2"><Check size={15} className="text-accent" /> {limits.maxProjects} projects</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-accent" /> {limits.maxSeats} seats</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-accent" /> {limits.maxFlagsPerProject} flags / project</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-accent" /> {limits.maxExperiments} experiments</li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-accent" /> {limits.maxMonthlyEvaluations.toLocaleString()} evaluations / mo
                </li>
              </ul>

              <Link
                href="/signup"
                className={`mt-6 rounded-rlz px-4 py-2.5 text-center text-sm font-medium transition-colors ${
                  featured
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "border border-border text-text hover:bg-surface-alt"
                }`}
              >
                Get started
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
