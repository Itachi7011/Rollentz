"use client";

import { useEffect, useState } from "react";
import { Users, Building2, Flag, FlaskConical, DollarSign, Activity } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { adminApi } from "@/lib/apiClient";

interface Overview {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalOrganizations: number;
  totalProjects: number;
  totalFlags: number;
  totalExperiments: number;
  activeSubscriptionCount: number;
  mrrCents: number;
  evaluationsLast30Days: number;
}

interface TimeseriesPoint {
  bucket: string;
  count: number;
}

interface RevenueRow {
  tier: string;
  count: number;
  mrrCents: number;
}

type Range = "today" | "week" | "month" | "year";

const RANGES: { value: Range; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
];

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [range, setRange] = useState<Range>("week");
  const [signups, setSignups] = useState<TimeseriesPoint[]>([]);
  const [evaluations, setEvaluations] = useState<TimeseriesPoint[]>([]);
  const [revenue, setRevenue] = useState<RevenueRow[]>([]);

  useEffect(() => {
    adminApi.get<Overview>("/analytics/overview").then(setOverview);
    adminApi.get<RevenueRow[]>("/analytics/revenue-by-plan").then(setRevenue);
  }, []);

  useEffect(() => {
    adminApi.get<TimeseriesPoint[]>(`/analytics/signups?range=${range}`).then(setSignups);
    adminApi.get<TimeseriesPoint[]>(`/analytics/evaluations?range=${range}`).then(setEvaluations);
  }, [range]);

  const cards = overview
    ? [
        { label: "Total users", value: overview.totalUsers.toLocaleString(), icon: Users, sub: `${overview.blockedUsers} blocked` },
        { label: "Organizations", value: overview.totalOrganizations.toLocaleString(), icon: Building2 },
        { label: "Flags", value: overview.totalFlags.toLocaleString(), icon: Flag, sub: `${overview.totalProjects} projects` },
        { label: "Experiments", value: overview.totalExperiments.toLocaleString(), icon: FlaskConical },
        { label: "MRR", value: `$${(overview.mrrCents / 100).toLocaleString()}`, icon: DollarSign, sub: `${overview.activeSubscriptionCount} active subs` },
        { label: "Evaluations (30d)", value: overview.evaluationsLast30Days.toLocaleString(), icon: Activity },
      ]
    : [];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-rlz border border-border bg-surface p-5">
              <div className="flex items-center gap-2 text-text-muted">
                <Icon size={16} />
                <span className="text-xs uppercase tracking-wide">{c.label}</span>
              </div>
              <div className="mt-2 font-display text-2xl font-semibold text-text">{c.value}</div>
              {c.sub && <div className="mt-0.5 text-xs text-text-muted">{c.sub}</div>}
            </div>
          );
        })}
      </div>

      <div className="flex w-fit items-center gap-1 rounded-rlz border border-border bg-surface p-1">
        {RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setRange(r.value)}
            className={`rounded-[8px] px-3 py-1.5 text-sm transition-colors ${
              range === r.value ? "bg-primary text-primary-foreground" : "text-text-muted hover:text-text"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-rlz border border-border bg-surface p-6">
          <h3 className="font-display text-sm font-semibold text-text">New signups</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={signups}>
                <defs>
                  <linearGradient id="signupFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="bucket" stroke="var(--color-text-muted)" fontSize={10} tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
                <Area type="monotone" dataKey="count" stroke="var(--color-primary)" fill="url(#signupFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-rlz border border-border bg-surface p-6">
          <h3 className="font-display text-sm font-semibold text-text">Flag evaluations</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evaluations}>
                <defs>
                  <linearGradient id="evalFillAdmin" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="bucket" stroke="var(--color-text-muted)" fontSize={10} tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
                <Area type="monotone" dataKey="count" stroke="var(--color-accent)" fill="url(#evalFillAdmin)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-rlz border border-border bg-surface p-6">
        <h3 className="font-display text-sm font-semibold text-text">Active subscriptions by plan</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="tier" stroke="var(--color-text-muted)" fontSize={12} />
              <YAxis stroke="var(--color-text-muted)" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
