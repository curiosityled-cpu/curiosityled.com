import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  CheckCircle,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import LeadershipLifecycleFilter from "@/components/intelligence/LeadershipLifecycleFilter";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The Leadership Intelligence Hub, rebuilt from the live page: the same
 * lifecycle filter, the same three headline cards, the same gradient hand-off
 * to Org Insights, the same distribution chart and 90-day narrative.
 */

const COLORS = {
  "At Risk": "#ef4444",
  Progressing: "#f59e0b",
  Ready: "#10b981",
};

const STATS = [
  {
    label: "At Risk",
    pct: 23,
    count: 9,
    icon: AlertTriangle,
    iconBg: "bg-red-50",
    iconColor: "text-red-500",
    valueColor: "text-red-600",
  },
  {
    label: "Progressing",
    pct: 35,
    count: 14,
    icon: TrendingUp,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-500",
    valueColor: "text-amber-600",
  },
  {
    label: "Ready",
    pct: 42,
    count: 17,
    icon: CheckCircle,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-500",
    valueColor: "text-emerald-600",
  },
];

const CHART = [
  { name: "At Risk", value: 9 },
  { name: "Progressing", value: 14 },
  { name: "Ready", value: 17 },
];

function StatCard({ label, pct, count, icon: Icon, iconBg, iconColor, valueColor }) {
  return (
    <Card className="rounded-2xl border-0 text-center shadow-sm">
      <CardContent className="py-6">
        <div className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <p className={`text-3xl font-bold ${valueColor}`}>{pct}%</p>
        <p className="mt-1 text-xs font-medium text-gray-600">{label}</p>
        <p className="mt-0.5 text-xs text-gray-400">
          {count} manager{count !== 1 ? "s" : ""}
        </p>
      </CardContent>
    </Card>
  );
}

export default function HubScreen({ activeAction, onAction, onInert }) {
  const [stage, setStage] = useState(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
          Leadership Intelligence
        </h1>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">
          Org-wide view across 40 leaders in your organisation.
        </p>
      </div>

      <LeadershipLifecycleFilter selectedStage={stage} onStageChange={setStage} />

      {stage && (
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs text-gray-500">Filtering by lifecycle stage:</span>
          <span className="text-xs font-semibold capitalize text-[#0202ff]">{stage}</span>
          <button
            type="button"
            onClick={() => setStage(null)}
            className="ml-1 text-xs text-gray-400 underline hover:text-gray-600"
          >
            Clear
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="mb-1 font-semibold text-gray-900">
              Dive Deeper into Aggregate Data
            </h3>
            <p className="text-sm text-gray-600">
              View the Capability vs. Execution Matrix and detailed organizational insights.
            </p>
          </div>
          <DemoControl
            id="open-org-insights"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#0202ff] px-4 py-2 text-sm font-medium text-white hover:bg-[#0101dd]"
          >
            Org Insights <ArrowRight className="h-4 w-4" />
          </DemoControl>
        </div>
      </div>

      <Card className="rounded-2xl border border-gray-100 shadow-sm">
        <CardHeader className="px-6 pb-2 pt-5">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <BarChart2 className="h-4 w-4 text-[#0202ff]" />
            Leadership Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={CHART} barSize={44}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  border: "none",
                  borderRadius: "10px",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgb(0 0 0 / 0.08)",
                }}
                cursor={{ fill: "#f9fafb" }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {CHART.map((entry) => (
                  <Cell key={entry.name} fill={COLORS[entry.name] || "#e5e7eb"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-0 bg-gray-50 shadow-sm">
        <CardContent className="px-6 py-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
            90-Day Leadership Story
          </p>
          <p className="text-sm leading-relaxed text-gray-900">
            9 managers are showing risk signals that warrant early intervention. 17 managers are
            progressing well on their leadership journey. 2 managers have not yet completed their
            assessment.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}