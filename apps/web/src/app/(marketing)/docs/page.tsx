import type { Metadata } from "next";
import { KeyRound, Rocket, Code2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Get started with Rollentz — API keys, evaluating flags, and tracking experiment conversions.",
};

export default function DocsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-text">Documentation</h1>
      <p className="mt-3 text-text-muted">
        Three steps to your first flag evaluation: create a project, grab an environment API key, and call the
        evaluation endpoint from your server.
      </p>

      <div className="mt-10 flex flex-col gap-8">
        <div>
          <div className="flex items-center gap-2 text-text">
            <Rocket size={18} className="text-primary" />
            <h2 className="font-display text-lg font-semibold">1. Create a project and flag</h2>
          </div>
          <p className="mt-2 text-sm text-text-muted">
            From your dashboard, create a project — it comes with a Development environment automatically. Add a
            flag with at least two variations (for a boolean flag, that's on/off).
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-text">
            <KeyRound size={18} className="text-primary" />
            <h2 className="font-display text-lg font-semibold">2. Generate an API key</h2>
          </div>
          <p className="mt-2 text-sm text-text-muted">
            Inside an environment, create a Server key for backend use or a Client key for browser/mobile use. Save
            it immediately — it's only shown once.
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-text">
            <Code2 size={18} className="text-primary" />
            <h2 className="font-display text-lg font-semibold">3. Evaluate a flag</h2>
          </div>
          <p className="mt-2 text-sm text-text-muted">Call the evaluation endpoint with your API key:</p>
          <pre className="mt-3 overflow-x-auto rounded-rlz border border-border bg-surface-alt p-4 font-mono text-xs leading-relaxed text-text">
{`curl -X POST https://api.rollentz.example.com/sdk/evaluate \\
  -H "X-Api-Key: rlz_server_xxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "externalUserId": "user_8421",
    "attributes": { "plan": "pro", "country": "US" }
  }'`}
          </pre>
          <p className="mt-3 text-sm text-text-muted">Response:</p>
          <pre className="mt-3 overflow-x-auto rounded-rlz border border-border bg-surface-alt p-4 font-mono text-xs leading-relaxed text-accent">
{`{
  "success": true,
  "data": {
    "flags": {
      "new-checkout-flow": {
        "value": true,
        "variationId": "on",
        "reason": "PERCENTAGE_ROLLOUT"
      }
    }
  }
}`}
          </pre>
        </div>
      </div>
    </section>
  );
}
