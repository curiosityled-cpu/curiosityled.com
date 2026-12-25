/**
 * TeamTree — a reporting line drawn as its org chart.
 *
 * One tree for every surface that shows a leader their team: nested indentation
 * for each level, expand and collapse per branch, and each person's own signals
 * on the row. Directs sit at the top level, everyone under them is a rollup, so
 * the shape of the line is readable at a glance rather than inferred from a list.
 *
 * `signals(node)` renders whatever that surface cares about — check-in recency in
 * Perform, development movement in My team's growth — so the chart stays the same
 * shape while the numbers beside it stay relevant.
 */
import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  AlertCircle,
  UserRound,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";

function initials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Branch({ node, byParent, collapsed, toggle, depth, signals }) {
  const kids = byParent.get(node.email) || [];
  const isOpen = !collapsed.has(node.email);
  const isFrontline = !!node.is_frontline;

  return (
    <div>
      <div
        className="flex items-center gap-2 rounded-lg py-2 pr-1 transition-colors hover:bg-muted/40"
        style={{ paddingLeft: depth * 14 }}
      >
        {kids.length > 0 ? (
          <button
            onClick={() => toggle(node.email)}
            className="flex h-4 w-4 flex-shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label={isOpen ? "Collapse reports" : "Expand reports"}
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}

        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
            isFrontline
              ? "bg-muted text-muted-foreground"
              : "bg-[#0202ff]/10 text-[#0202ff]"
          }`}
        >
          {initials(node.full_name)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-medium text-foreground">{node.full_name}</p>
            {node.at_risk && (
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-amber-500" />
            )}
          </div>
          <p className="truncate text-[10px] text-muted-foreground">
            {node.current_role || node.email}
          </p>
        </div>

        {signals ? <div className="flex flex-shrink-0 items-center gap-3">{signals(node)}</div> : null}

        {isFrontline && (
          <span className="hidden flex-shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
            Frontline
          </span>
        )}

        {kids.length > 0 && (
          <span className="flex-shrink-0 whitespace-nowrap text-[10px] text-muted-foreground">
            {kids.length} {kids.length === 1 ? "report" : "reports"}
          </span>
        )}
      </div>

      {isOpen && kids.length > 0 && (
        <div className="ml-[26px] border-l border-border/70">
          {kids.map((kid) => (
            <Branch
              key={kid.email}
              node={kid}
              byParent={byParent}
              collapsed={collapsed}
              toggle={toggle}
              depth={depth + 1}
              signals={signals}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeamTree({ nodes = [], signals, empty, defaultCollapseDepth = 3, controls = false }) {
  const byParent = useMemo(() => {
    const map = new Map();
    for (const node of nodes) {
      const key = node.parent_email || null;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(node);
    }
    return map;
  }, [nodes]);

  // A node whose manager is not in the tree is still shown, as a root, so nobody
  // in the reporting line can silently drop out of the chart.
  const roots = useMemo(() => {
    const known = new Set(nodes.map((node) => node.email));
    return nodes.filter((node) => !node.parent_email || !known.has(node.parent_email));
  }, [nodes]);

  const [collapsed, setCollapsed] = useState(
    () => new Set(nodes.filter((node) => (node.depth || 0) >= defaultCollapseDepth).map((node) => node.email))
  );

  const toggle = (email) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });

  // Only branches can be folded, so the controls appear only when the line has
  // one, and "collapse all" folds exactly those branches rather than every row.
  const branchEmails = useMemo(
    () => nodes.filter((node) => (byParent.get(node.email) || []).length > 0).map((node) => node.email),
    [nodes, byParent]
  );
  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => setCollapsed(new Set(branchEmails));

  if (roots.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <UserRound className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          {empty || "No reporting lines set up yet."}
        </p>
      </div>
    );
  }

  return (
    <div>
      {controls && branchEmails.length > 0 && (
        <div className="flex items-center justify-end gap-1 pb-1">
          <button
            onClick={expandAll}
            className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronsUpDown className="h-2.5 w-2.5" /> Expand all
          </button>
          <button
            onClick={collapseAll}
            className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronsDownUp className="h-2.5 w-2.5" /> Collapse all
          </button>
        </div>
      )}
      {roots.map((root) => (
        <Branch
          key={root.email}
          node={root}
          byParent={byParent}
          collapsed={collapsed}
          toggle={toggle}
          depth={0}
          signals={signals}
        />
      ))}
    </div>
  );
}