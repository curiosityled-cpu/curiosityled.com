import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import LeadCard from "@/components/lead/ui/LeadCard";

export default function ZoneCard({
  title,
  icon: Icon,
  iconColor = "text-[#0202ff]",
  accentColor = "#0202ff",
  className,
  collapsible = false,
  defaultExpanded = true,
  children,
}) {
  const storageKey = `cl_collapse_${title}`;
  const [expanded, setExpanded] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved !== null ? JSON.parse(saved) : defaultExpanded;
    } catch { return defaultExpanded; }
  });
  const toggleExpanded = () => {
    const newVal = !expanded;
    setExpanded(newVal);
    try { localStorage.setItem(storageKey, JSON.stringify(newVal)); } catch {}
  };

  return (
    <LeadCard padded={false} className={cn("overflow-hidden", className)}>
      <div className="h-0.5 w-full" style={{ backgroundColor: accentColor }} />
      {collapsible ? (
        <button
          type="button"
          onClick={toggleExpanded}
          className="flex items-center gap-2.5 px-5 py-3.5 w-full text-left transition-colors group"
        >
          {Icon && <Icon className={cn("w-4 h-4 flex-shrink-0", iconColor)} />}
          <p className="text-sm font-semibold text-[var(--ld-text)] flex-1">{title}</p>
          {expanded
            ? <ChevronUp className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
            : <ChevronDown className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />}
        </button>
      ) : (
        <div className="flex items-center gap-2.5 px-5 py-3.5">
          {Icon && <Icon className={cn("w-4 h-4 flex-shrink-0", iconColor)} />}
          <p className="text-sm font-semibold text-[var(--ld-text)] flex-1">{title}</p>
        </div>
      )}
      {(!collapsible || expanded) && (
        <div className="px-5 pb-5 space-y-4 border-t border-[var(--ld-border)] pt-4">
          {children}
        </div>
      )}
    </LeadCard>
  );
}