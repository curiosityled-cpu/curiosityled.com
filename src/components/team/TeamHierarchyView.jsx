/**
 * TeamHierarchyView — the team roster, drawn as its reporting tree.
 *
 * This is the only roster view: it keeps the chart's reporting lines and adds
 * the flat list's behaviours — each person shows their goal and assessment
 * signals on the row, and opening anyone reveals their full read in place.
 * Frontline roster-only staff are nodes in the same tree, nested under the
 * manager they are aligned to, so the chart shows the whole team.
 */
import React, { useMemo, useState } from "react";
import {
  ChevronDown, ChevronRight, AlertCircle, UserRound, Target, BarChart3,
} from "lucide-react";
import MemberDetailPanel from "@/components/team/MemberDetailPanel";

function initials(name) {
  if (!name) return "?";
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function Pill({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className={`w-3.5 h-3.5 ${color}`} />
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="text-xs font-semibold text-card-foreground">{value}</span>
    </div>
  );
}

function Branch({ node, byParent, collapsed, toggle, depth, openEmail, onOpen }) {
  const kids = byParent.get(node.email) || [];
  const isOpen = !collapsed.has(node.email);
  const expanded = openEmail === node.email;
  const isFrontline = !!node.is_frontline;

  return (
    <div>
      <div
        className={`flex items-center gap-2 py-2 pr-1 rounded-lg transition-colors ${
          expanded ? "bg-[#0202ff]/[0.07]" : "hover:bg-muted/40"
        }`}
        style={{ paddingLeft: depth * 14 }}
      >
        {kids.length > 0 ? (
          <button
            onClick={() => toggle(node.email)}
            className="w-4 h-4 flex items-center justify-center text-muted-foreground hover:text-foreground flex-shrink-0"
            aria-label={isOpen ? "Collapse reports" : "Expand reports"}
          >
            {isOpen
              ? <ChevronDown className="w-3.5 h-3.5" />
              : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}

        <button
          onClick={() => onOpen(node.email)}
          className="flex items-center gap-2 flex-1 min-w-0 text-left"
          aria-expanded={expanded}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-semibold flex-shrink-0 ${
              isFrontline
                ? "bg-muted text-muted-foreground"
                : expanded
                  ? "bg-[#0202ff] text-white"
                  : "bg-[#0202ff]/10 text-[#0202ff]"
            }`}
          >
            {initials(node.full_name)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium text-card-foreground truncate">
                {node.full_name}
              </p>
              {node.at_risk && <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
            </div>
            <p className="text-[10px] text-muted-foreground truncate">
              {node.current_role || node.email}
            </p>
          </div>

          {!isFrontline && (
            <div className="hidden sm:flex items-center gap-4 flex-shrink-0">
              <Pill
                icon={Target}
                label="Goals"
                value={`${node.goals?.completed || 0}/${node.goals?.total || 0}`}
                color="text-[#0202ff]"
              />
              <Pill
                icon={BarChart3}
                label="Score"
                value={node.assessments?.latest_overall_pct != null ? `${node.assessments.latest_overall_pct}%` : "—"}
                color="text-emerald-600"
              />
            </div>
          )}

          {isFrontline && (
            <span
              className={`text-[10px] font-medium rounded px-1.5 py-0.5 flex-shrink-0 border ${
                node.teams_connected
                  ? "text-emerald-600 bg-emerald-50 border-emerald-200"
                  : "text-amber-600 bg-amber-50 border-amber-200"
              }`}
            >
              {node.teams_connected ? "Teams" : "Web link"}
            </span>
          )}

          {kids.length > 0 && (
            <span className="text-[10px] text-muted-foreground flex-shrink-0 whitespace-nowrap">
              {kids.length} {kids.length === 1 ? "report" : "reports"}
            </span>
          )}

          {expanded
            ? <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            : <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
        </button>
      </div>

      {expanded && (
        <div className="pb-2" style={{ paddingLeft: depth * 14 + 26 }}>
          <MemberDetailPanel member={node} />
        </div>
      )}

      {isOpen && kids.length > 0 && (
        <div className="ml-[26px] border-l border-border/70">
          {kids.map((k) => (
            <Branch
              key={k.email}
              node={k}
              byParent={byParent}
              collapsed={collapsed}
              toggle={toggle}
              depth={depth + 1}
              openEmail={openEmail}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeamHierarchyView({ nodes = [], fullHeight = false }) {
  const byParent = useMemo(() => {
    const map = new Map();
    for (const n of nodes) {
      const key = n.parent_email || null;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(n);
    }
    return map;
  }, [nodes]);

  const roots = byParent.get(null) || [];

  // Deep levels start collapsed so the chart opens at a readable size.
  const [collapsed, setCollapsed] = useState(
    () => new Set(nodes.filter((n) => (n.depth || 0) >= 2).map((n) => n.email))
  );
  const [openEmail, setOpenEmail] = useState(null);

  const toggle = (email) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });

  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => setCollapsed(new Set(nodes.map((n) => n.email)));

  if (roots.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <UserRound className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
        <p className="text-xs text-muted-foreground">
          No reporting lines set up yet. Assign managers to people and the chart builds itself.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[10px] text-muted-foreground">
          {nodes.length} {nodes.length === 1 ? "person" : "people"}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={expandAll}
            className="text-[10px] font-semibold text-[#0202ff] hover:underline"
          >
            Expand all
          </button>
          <span className="text-[10px] text-border">·</span>
          <button
            onClick={collapseAll}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
          >
            Collapse all
          </button>
        </div>
      </div>

      <div className={`${fullHeight ? "max-h-none" : "max-h-[460px]"} overflow-y-auto px-3 pb-2`}>
        {roots.map((root) => (
          <Branch
            key={root.email}
            node={root}
            byParent={byParent}
            collapsed={collapsed}
            toggle={toggle}
            depth={0}
            openEmail={openEmail}
            onOpen={(email) => setOpenEmail((cur) => (cur === email ? null : email))}
          />
        ))}
      </div>
    </div>
  );
}