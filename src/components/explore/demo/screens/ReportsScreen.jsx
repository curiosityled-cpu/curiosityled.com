import React from "react";
import {
  BarChart3,
  CheckCircle,
  Download,
  Edit,
  FileText,
  Library,
  Mail,
  Pause,
  Send,
  Share2,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * Report Manager, rebuilt to the live page's markup: the same pill tabs, the
 * same filter strip, the same table of scheduled reports. The one control the
 * visitor is asked to press is the generate action on the board pack.
 */

const TABS = [
  { id: "reports", label: "My Reports", icon: FileText },
  { id: "delivery", label: "Delivery", icon: Send },
  { id: "library", label: "Library", icon: Library },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const REPORTS = [
  {
    name: "Weekly board pack",
    schedule: "Weekly on Monday",
    recipients: 6,
    format: "PDF",
    status: "active",
    last: "Mar 3, 2026 09:00",
    generations: 14,
  },
  {
    name: "Site load — 30 day",
    schedule: "Monthly on day 1",
    recipients: 4,
    format: "PDF",
    status: "active",
    last: "Mar 1, 2026 07:30",
    generations: 6,
  },
  {
    name: "Leadership risk register",
    schedule: "Every 14 days",
    recipients: 2,
    format: "CSV",
    status: "paused",
    last: "Feb 18, 2026 11:12",
    generations: 9,
  },
];

function Filters() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {["All Status", "Format", "Schedule", "Sort by"].map((label) => (
        <div
          key={label}
          className="flex h-8 w-28 items-center justify-between rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-600"
        >
          {label}
          <span className="text-[9px] text-gray-400">▾</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsScreen({ step, activeAction, onAction, onInert }) {
  if (step?.variant === "sent") {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
            Report Manager
          </h1>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">
            Create, schedule, and deliver organizational analytics reports
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-emerald-900">
                Weekly board pack generated
              </p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-800">
                6 recipients · PDF · 14th generation. Delivered from the same records the managers
                worked in this week, so nobody reconciles two versions of the number.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-emerald-800">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 font-semibold">
                  <Mail className="h-3 w-3" /> 6 directors
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 font-semibold">
                  <FileText className="h-3 w-3" /> 12 pages
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 font-semibold">
                  Sent 08:55
                </span>
              </div>
            </div>
          </div>
        </div>

        <DemoControl
          id="send-board-pack"
          activeAction={activeAction}
          onAction={onAction}
          onInert={onInert}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0101dd]"
        >
          <Send className="h-3.5 w-3.5" />
          Send it to the board
        </DemoControl>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
          Report Manager
        </h1>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">
          Create, schedule, and deliver organizational analytics reports
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === "reports";
          return (
            <div
              key={tab.id}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium ${
                active ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {tab.label}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-700">Your Reports</h3>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700">
            <FileText className="h-3.5 w-3.5" /> Use Template
          </span>
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0202ff] px-2.5 text-xs font-medium text-white">
            New Report
          </span>
        </div>
      </div>

      <Filters />

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report Name</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Recipients</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Generated</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {REPORTS.map((report) => (
                <TableRow key={report.name}>
                  <TableCell className="font-medium">{report.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{report.schedule}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1 text-xs text-gray-600">
                      <Mail className="h-3 w-3" />
                      {report.recipients}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge>{report.format}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        report.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }
                    >
                      {report.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">{report.last}</div>
                    <div className="mt-1 text-xs text-gray-500">
                      {report.generations} generations
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      {report.name === "Weekly board pack" ? (
                        <DemoControl
                          id="generate-report"
                          activeAction={activeAction}
                          onAction={onAction}
                          onInert={onInert}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                          <Download className="h-3 w-3" />
                        </DemoControl>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-700">
                          <Download className="h-3 w-3" />
                        </span>
                      )}
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-700">
                        <Pause className="h-3 w-3" />
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-700">
                        <Share2 className="h-3 w-3" />
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-700">
                        <Edit className="h-3 w-3" />
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-red-600">
                        <Trash2 className="h-3 w-3" />
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}