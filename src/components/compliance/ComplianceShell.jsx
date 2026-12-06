import React from "react";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import ComplianceNav from "./ComplianceNav";
import { Info } from "lucide-react";

/**
 * Shared shell for every compliance screen: page title, register navigation and
 * one honest standing note about what this documentation can and cannot say.
 */
export default function ComplianceShell({ title, subtitle, action, children, showNote = true }) {
  return (
    <MVPPageLayout title={title} subtitle={subtitle} action={action}>
      <div className="print:hidden">
        <ComplianceNav />
      </div>

      {showNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-700" />
          <p className="text-[13px] leading-relaxed text-amber-900">
            Working documentation for readiness and auditor review. Nothing here is a certification,
            a SOC 2 report, or an audit opinion. A control counts as verified only when operating
            evidence is attached and an owner has confirmed it.
          </p>
        </div>
      )}

      {children}
    </MVPPageLayout>
  );
}