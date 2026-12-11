/**
 * The integration library catalogue.
 *
 * This is shared product metadata: what an integration is, what data it brings
 * in, and how its credential is held. It never holds a credential and never
 * holds tenant data — those live per client, behind the server.
 */
export const INTEGRATION_CATALOG = [
  {
    key: "homebase",
    name: "Homebase",
    category: "Workforce",
    icon: "clock",
    description:
      "Bring employee roster and time & labor from Homebase into Curiosity Led reporting.",
    dataTypes: ["Roster", "Time & labor"],
    credentialModel: "Own API key per client",
    path: "/integrations/homebase",
    status: "live",
  },
  {
    key: "teams",
    name: "Microsoft Tenant",
    category: "Collaboration",
    icon: "bot",
    description:
      "The Microsoft tenant Atreus answers and acts inside: identity links, permitted actions and context sources, governed per client.",
    dataTypes: ["Identity", "Actions"],
    credentialModel: "Tenant connection",
    path: "/teams-integration",
    status: "elsewhere",
  },
  {
    key: "calendars",
    name: "Calendars",
    category: "Calendar",
    icon: "calendar",
    description:
      "Google Calendar and the other calendar providers your people use, each connected in that person's own account so meetings and availability stay current.",
    dataTypes: ["Meetings", "Availability"],
    credentialModel: "Per-person sign-in",
    path: null,
    status: "personal",
  },
  {
    key: "slack",
    name: "Slack",
    category: "Collaboration",
    icon: "message",
    description:
      "Send check-in nudges, reminders and Atreus prompts into the Slack channels your teams already work in.",
    dataTypes: ["Nudges", "Channels"],
    credentialModel: "Workspace connection",
    path: null,
    status: "available",
  },
  {
    key: "sftp",
    name: "Performance data feed",
    category: "Workforce",
    icon: "database",
    description:
      "A managed file feed for performance and HRIS extracts, scheduled by the platform.",
    dataTypes: ["Performance", "HRIS"],
    credentialModel: "Platform-managed",
    path: null,
    status: "managed",
  },
];

export const STATUS_STYLES = {
  connected: { label: "Connected", className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  attention: { label: "Needs attention", className: "bg-amber-500/10 text-amber-700 border-amber-500/20" },
  idle: { label: "Not connected", className: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
  elsewhere: { label: "Set up in its console", className: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
  managed: { label: "Platform-managed", className: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
  personal: { label: "Per person", className: "bg-blue-500/10 text-blue-700 border-blue-500/20" },
  available: { label: "Available", className: "bg-violet-500/10 text-violet-700 border-violet-500/20" },
};

export function integrationStatusStyle(key) {
  return STATUS_STYLES[key] || STATUS_STYLES.idle;
}