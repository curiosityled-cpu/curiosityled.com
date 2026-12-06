import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Gauge, Compass, ShieldCheck, ScrollText, FolderCheck, UserCheck,
  AlertTriangle, ListChecks, Table2, ClipboardList, PackageCheck,
} from "lucide-react";

export const COMPLIANCE_TABS = [
  { label: "Overview", path: "/compliance", icon: Gauge },
  { label: "Scope", path: "/compliance/scope", icon: Compass },
  { label: "Controls", path: "/compliance/controls", icon: ShieldCheck },
  { label: "Access review", path: "/compliance/access-review", icon: UserCheck },
  { label: "Policies", path: "/compliance/policies", icon: ScrollText },
  { label: "Evidence", path: "/compliance/evidence", icon: FolderCheck },
  { label: "Risks", path: "/compliance/risks", icon: AlertTriangle },
  { label: "Gaps", path: "/compliance/gaps", icon: ListChecks },
  { label: "SoA", path: "/compliance/soa", icon: Table2 },
  { label: "Auditor requests", path: "/compliance/audit", icon: ClipboardList },
  { label: "Package", path: "/compliance/package", icon: PackageCheck },
];

export default function ComplianceNav() {
  const { pathname } = useLocation();

  return (
    <div className="-mx-1 overflow-x-auto">
      <nav className="flex items-center gap-1 min-w-max px-1 pb-1">
        {COMPLIANCE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.path === "/compliance"
              ? pathname === "/compliance" || pathname === "/compliance/"
              : pathname.startsWith(tab.path);
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={
                active
                  ? "inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12.5px] font-semibold text-white shadow-sm"
                  : "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}