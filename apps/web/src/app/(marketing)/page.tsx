import Link from "next/link";
import { Flag, GitBranch, Users, FlaskConical, ArrowRight, Check } from "lucide-react";
import { RolloutMark } from "@/components/RolloutMark";

const SECTIONS = [
  {
    id: "feature-flags",
    icon: Flag,
    eyebrow: "flag.key = \"new-checkout-flow\"",
    title: "Turn features on and off without a deploy",
    body: "Wrap any code path in a flag and control it from the dashboard — no redeploy, no waiting on CI. Boolean, string, number, or JSON variations, evaluated in single-digit milliseconds.",
    points: ["Per-environment configuration", "Instant toggles, no cache to bust", "Server and client SDKs"],
  },
  {
    id: "gradual-rollouts",
    icon: GitBranch,
    eyebrow: "rollout = 1% → 5% → 25% → 100%",
    title: "Ship to 1% before you ship to everyone",
    body: "Every flag ramps on a percentage dial, not a switch. The same user always lands in the same bucket, so nobody flickers between old and new as you dial the rollout up.",
    points: ["Deterministic, sticky bucketing", "Roll back a bad release in seconds", "AI-suggested next ramp step"],
  },
  {
    id: "segmentation",
    icon: Users,
    eyebrow: "segment = \"enterprise-beta-testers\"",
    title: "Target the exact users who matter",
    body: "Build reusable audiences from any user attribute — plan tier, region, signup cohort — and layer targeting rules on top of a rollout percentage for precise control.",
    points: ["Reusable segments across flags", "Rule priority and fallthrough logic", "Attribute-based targeting"],
  },
  {
    id: "experiments",
    icon: FlaskConical,
    eyebrow: "goal.eventKey = \"checkout_completed\"",
    title: "Measure impact, not guesses",
    body: "Turn any flag into an A/B experiment. Rollentz assigns variations, tracks your conversion events, and reports lift per variation — so a rollout decision is a measurement, not a hunch.",
    points: ["Sticky variation assignment", "Primary and secondary goals", "Per-variation conversion rates"],
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="rollentz-hero relative overflow-hidden px-4 pb-24 pt-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            // flag: new-checkout-flow
          </span>
          <h1 className="mt-5 text-balance font-display text-4xl font-semibold leading-[1.1] text-text sm:text-6xl">
            Ship it to 1% before you ship it to everyone.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-text-muted">
            Rollentz is feature flag and gradual rollout infrastructure for teams that release often —
            targeted segments, sticky percentage rollouts, and built-in experiments, without touching a deploy pipeline.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="flex items-center gap-2 rounded-rlz bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-transform duration-150 hover:scale-[1.02]"
            >
              Start for free <ArrowRight size={16} />
            </Link>
            <Link
              href="/docs"
              className="rounded-rlz border border-border px-5 py-3 text-sm font-medium text-text transition-colors hover:bg-surface-alt"
            >
              Read the docs
            </Link>
          </div>
        </div>

        {/* Signature visual — a large rollout gauge with a live-looking readout */}
        <div className="mx-auto mt-16 flex max-w-lg items-center justify-center gap-6 rounded-rlz border border-border bg-surface p-6 shadow-sm">
          <RolloutMark size={72} percentage={42} />
          <div className="text-left">
            <div className="font-mono text-2xl font-semibold text-text">42%</div>
            <div className="text-sm text-text-muted">of production traffic on the new checkout flow</div>
            <div className="mt-1 font-mono text-xs text-accent">reason: PERCENTAGE_ROLLOUT</div>
          </div>
        </div>
      </section>

      {/* Product sections */}
      {SECTIONS.map((section, i) => {
        const Icon = section.icon;
        const reversed = i % 2 === 1;
        return (
          <section
            key={section.id}
            id={section.id}
            className="rollentz-section border-t border-border px-4 py-20 sm:px-6 lg:px-8"
          >
            <div
              className={`mx-auto flex max-w-6xl flex-col items-center gap-12 lg:flex-row ${
                reversed ? "lg:flex-row-reverse" : ""
              }`}
            >
              <div className="flex-1">
                <div className="flex h-11 w-11 items-center justify-center rounded-rlz bg-surface-alt text-primary">
                  <Icon size={20} />
                </div>
                <span className="mt-4 block font-mono text-xs text-text-muted">{section.eyebrow}</span>
                <h2 className="mt-2 font-display text-3xl font-semibold text-text">{section.title}</h2>
                <p className="mt-4 text-text-muted">{section.body}</p>
                <ul className="mt-5 flex flex-col gap-2.5">
                  {section.points.map((point) => (
                    <li key={point} className="flex items-center gap-2 text-sm text-text">
                      <Check size={16} className="text-accent" /> {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex-1">
                <div className="rounded-rlz border border-border bg-surface-alt p-6 font-mono text-xs leading-relaxed text-text-muted">
                  <div className="text-text">{`> POST /sdk/evaluate`}</div>
                  <div className="mt-2">{`{`}</div>
                  <div className="pl-4">{`"externalUserId": "user_8421",`}</div>
                  <div className="pl-4">{`"attributes": { "plan": "pro" }`}</div>
                  <div>{`}`}</div>
                  <div className="mt-4 text-accent">{`← { "flags": { "${section.id}": { "value": true } } }`}</div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {/* CTA */}
      <section className="rollentz-cta border-t border-border px-4 py-20 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-semibold text-text sm:text-4xl">Ready to ship safer?</h2>
        <p className="mx-auto mt-3 max-w-lg text-text-muted">
          Free while you're getting started — no credit card required.
        </p>
        <Link
          href="/signup"
          className="mt-7 inline-flex items-center gap-2 rounded-rlz bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform duration-150 hover:scale-[1.02]"
        >
          Create your workspace <ArrowRight size={16} />
        </Link>
      </section>
    </>
  );
}
