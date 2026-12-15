import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Database,
  Plug,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

/**
 * DataConfidenceDialog — the provenance list behind every Hub figure, opened
 * from the Data Confidence scorecard.
 *
 * Rendered only from the server's own read of this tenant's records and stored
 * connections. There is no demo path: a source marked simulated is dropped
 * before it can reach the screen, so a fixture can never be presented as a
 * connected system.
 */

const STATUS = {
  connected: {
    label: "Connected",
    icon: CheckCircle2,
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  pending: {
    label: "Pending approval",
    icon: Clock,
    pill: "bg-amber-50 text-amber-700 border-amber-200",
  },
  attention: {
    label: "Needs attention",
    icon: AlertTriangle,
    pill: "bg-red-50 text-red-700 border-red-200",
  },
  not_connected: {
    label: "Not connected",
    icon: XCircle,
    pill: "bg-gray-50 text-gray-600 border-gray-200",
  },
};

function SourceRow({ source }) {
  const status = STATUS[source.status] || STATUS.not_connected;
  const StatusIcon = status.icon;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <StatusIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                source.connected ? "text-emerald-600" : "text-gray-400"
              }`}
            />
            <span className="text-sm font-semibold text-gray-900">{source.label}</span>
            {source.kind === "platform" && (
              <span className="text-[10px] uppercase tracking-wide text-gray-400">
                platform
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-1 leading-relaxed">{source.detail}</p>
        </div>
        <Badge variant="outline" className={`${status.pill} text-[10px] shrink-0`}>
          {status.label}
        </Badge>
      </div>

      {source.metrics?.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
          {source.metrics.map((m) => (
            <span key={m.label} className="text-[11px] text-gray-500">
              <span className="font-semibold text-gray-800">{m.value}</span> {m.label.toLowerCase()}
            </span>
          ))}
        </div>
      )}

      {source.content_policy && (
        <p className="text-[11px] text-gray-400 mt-2 leading-snug flex items-start gap-1">
          <ShieldCheck className="w-3 h-3 mt-0.5 shrink-0" />
          {source.content_policy}
        </p>
      )}
    </div>
  );
}

export default function DataConfidenceDialog({
  open,
  onOpenChange,
  dataSources,
  loading,
  error,
  onRefresh,
}) {
  // Belt and braces: a simulated source can never be displayed in the Hub.
  const sources = (dataSources?.sources || []).filter((s) => s && s.simulated !== true);
  const platformSources = sources.filter((s) => s.kind === "platform");
  const integrationSources = sources.filter((s) => s.kind === "integration");
  const summary = dataSources?.summary || null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-base flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-500" />
                Data confidence — where these numbers come from
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500 mt-1">
                Every figure in the Hub rests on one of these sources. A source counts
                as connected only when this organisation&apos;s own records or its own
                stored connection say so.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {summary && (
                <Badge
                  variant="outline"
                  className={
                    summary.platform_only
                      ? "bg-slate-50 text-slate-600 border-slate-200 text-[10px]"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]"
                  }
                >
                  {summary.platform_only
                    ? "Platform-native only"
                    : `${summary.integration_connected} of ${summary.integration_total} external sources`}
                </Badge>
              )}
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors"
                  title="Re-read connected sources"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {loading && sources.length === 0 && (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 rounded-lg bg-gray-100 animate-pulse" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs text-amber-800">
                Connected sources could not be read ({error}). No figure in the Hub is
                backed by a source until this loads.
              </p>
            </div>
          )}

          {!loading && !error && sources.length === 0 && (
            <div className="rounded-lg border border-dashed border-gray-300 p-4 text-center">
              <p className="text-xs text-gray-600">
                No sources are connected for this organisation yet, so the Hub has
                nothing to report. Check-ins are the fastest way to start.
              </p>
            </div>
          )}

          {platformSources.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2">
                Platform-native records
              </p>
              <div className="space-y-2">
                {platformSources.map((s) => (
                  <SourceRow key={s.key} source={s} />
                ))}
              </div>
            </div>
          )}

          {integrationSources.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1.5">
                <Plug className="w-3 h-3" />
                External connections
              </p>
              <div className="space-y-2">
                {integrationSources.map((s) => (
                  <SourceRow key={s.key} source={s} />
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-gray-400 leading-relaxed border-t border-gray-100 pt-3">
            Simulated or demonstration data cannot appear in the Hub: every source
            above is read from this organisation&apos;s own records and connections,
            and anything flagged as simulated is discarded before it is shown.
            {dataSources?.generated_at && (
              <> Read at {new Date(dataSources.generated_at).toLocaleString()}.</>
            )}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}