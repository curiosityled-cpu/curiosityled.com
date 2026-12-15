import React, { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import { BAND_STYLE, CONTRACT_STYLE, INTERVENTION_TYPE_LABEL, deltaLabel, money } from "@/lib/exposureFormat";
import { toast } from "sonner";

/**
 * The people assurance pack — the artifact a BPO takes into a client QBR.
 *
 * It carries only what this tenant actually holds: participation and its change,
 * the drivers behind the exposure figure, the contract position where a leaver
 * count exists, and the interventions with their measured effect. The
 * assumptions are printed with the cost so the client can challenge the model
 * rather than the number.
 */
export default function AccountAssurancePack({ open, onOpenChange, account, assumptions }) {
  const clientId = useActiveClientId();
  const sheetRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const { data: ledger } = useQuery({
    queryKey: ["intervention-ledger", clientId, account?.account_id],
    queryFn: async () => {
      const res = await base44.functions.invoke("getInterventionLedger", {
        client_id: clientId || undefined,
        account_id: account.account_id,
      });
      return res?.data || null;
    },
    enabled: open && !!clientId && !!account?.account_id,
    staleTime: 2 * 60 * 1000,
  });

  if (!account) return null;

  const currency = account.currency || assumptions?.currency || "USD";
  const band = BAND_STYLE[account.band] || BAND_STYLE.unknown;
  const contract = CONTRACT_STYLE[account.contract?.status] || CONTRACT_STYLE.unknown;
  const interventions = ledger?.interventions || [];
  const measured = interventions.filter((i) => i.measured);

  const download = async () => {
    if (!sheetRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        windowWidth: sheetRef.current.scrollWidth,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeName = String(account.name || "account").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      pdf.save(`people-assurance-${safeName}-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success("Assurance pack downloaded");
    } catch (error) {
      toast.error("Could not generate the pack.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-base">People assurance pack</DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                {account.name} · {account.headcount} people · generated {new Date().toISOString().slice(0, 10)}
              </DialogDescription>
            </div>
            <Button size="sm" variant="outline" className="h-8 text-[11px] shrink-0" onClick={download} disabled={downloading}>
              {downloading ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
              Download PDF
            </Button>
          </div>
        </DialogHeader>

        <div ref={sheetRef} className="px-6 py-5 bg-white space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0202ff]">Curiosity Led · People assurance</p>
              <h2 className="text-xl font-bold text-gray-900 mt-1">{account.name}</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {account.industry ? `${account.industry} · ` : ""}
                {account.status || "active"} · 14-day leadership window
              </p>
            </div>
            <Badge variant="outline" className={`text-[10px] ${band.cls}`}>
              {band.label} exposure{account.risk_index != null ? ` · ${account.risk_index}/100` : ""}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "People assigned", value: String(account.headcount ?? 0) },
              {
                label: "Participation (14d)",
                value: account.participation_pct == null ? "—" : `${account.participation_pct}%`,
                note: deltaLabel(account.participation_delta),
              },
              {
                label: "Projected attrition",
                value: account.projected_attrition_pct == null ? "—" : `${account.projected_attrition_pct}%`,
                note: account.expected_leavers != null ? `${account.expected_leavers} seats / 12m` : null,
              },
              { label: "Cost at risk (12m)", value: money(account.cost_at_risk, currency) },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-gray-100 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{kpi.label}</p>
                <p className="text-lg font-bold text-gray-900">{kpi.value}</p>
                {kpi.note ? <p className="text-[10px] text-gray-400">{kpi.note}</p> : null}
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-2">What drives the figure</p>
              {account.drivers?.length ? (
                <div className="space-y-2">
                  {account.drivers.map((d) => (
                    <div key={d.key}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-gray-700">{d.label}</span>
                        <span className="text-gray-400">{d.points} pts</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 mt-1 overflow-hidden">
                        <div className="h-full rounded-full bg-[#0202ff]/70" style={{ width: `${Math.round(d.value * 100)}%` }} />
                      </div>
                      <p className="text-[10px] text-gray-500 mt-0.5">{d.detail}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  Not enough recorded data to model exposure for this account yet.
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-2">Contract position</p>
              <div className="rounded-xl border border-gray-100 px-3 py-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-600">Attrition ceiling</span>
                  <span className="text-xs font-semibold text-gray-900">
                    {contract.threshold_pct == null ? "not set" : `${contract.threshold_pct}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-600">Actual (12m)</span>
                  <span className="text-xs font-semibold text-gray-900">
                    {contract.actual_attrition_pct == null ? "not counted" : `${contract.actual_attrition_pct}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-600">Position</span>
                  <Badge variant="outline" className={`text-[10px] ${contract.cls}`}>{contract.label}</Badge>
                </div>
                {contract.gap_pp != null ? (
                  <p className="text-[10px] text-gray-500">
                    {contract.gap_pp > 0 ? `${contract.gap_pp} pts above` : `${Math.abs(contract.gap_pp)} pts below`} the ceiling.
                  </p>
                ) : (
                  <p className="text-[10px] text-gray-500">
                    No leaver count recorded for this account, so no comparison is claimed.
                  </p>
                )}
              </div>

              <p className="text-[10px] text-gray-500 mt-3 leading-relaxed">
                Modelled on {money(account.basis?.replacement_cost ?? assumptions?.replacement_cost, currency)} per
                replacement and a {account.basis?.baseline_annual_attrition_pct ?? assumptions?.baseline_annual_attrition_pct}%
                baseline attrition rate. Risk-adjusted, not a prediction about any individual.
              </p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-2">
              Interventions and measured effect
            </p>
            {interventions.length ? (
              <div className="space-y-1.5">
                {interventions.slice(0, 8).map((i) => (
                  <div key={i.id} className="rounded-xl border border-gray-100 px-3 py-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-gray-900 truncate">{i.title}</p>
                        <p className="text-[10px] text-gray-500">
                          {INTERVENTION_TYPE_LABEL[i.intervention_type] || i.intervention_type} ·{" "}
                          {i.start_date}
                          {i.end_date ? ` → ${i.end_date}` : " → running"}
                          {i.owner_email ? ` · ${i.owner_email}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {i.measured ? (
                          <p className={`text-xs font-semibold ${(i.delta_pp || 0) > 0 ? "text-emerald-700" : (i.delta_pp || 0) < 0 ? "text-red-600" : "text-gray-600"}`}>
                            {i.before_pct ?? "—"}% → {i.after_pct ?? "—"}%
                            <span className="ml-1 text-[10px] font-medium">
                              ({i.delta_pp > 0 ? "+" : ""}{i.delta_pp} pts)
                            </span>
                          </p>
                        ) : (
                          <p className="text-[10px] text-gray-400 max-w-[180px]">{i.not_measured_reason}</p>
                        )}
                        {i.met != null ? (
                          <p className={`text-[10px] ${i.met ? "text-emerald-700" : "text-amber-700"}`}>
                            {i.met ? "Met expectation" : "Below expectation"}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
                {interventions.length > 8 ? (
                  <p className="text-[10px] text-gray-400">+{interventions.length - 8} more in the ledger.</p>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">
                No interventions are recorded for this account, so no effect is claimed.
              </p>
            )}
          </div>

          <div className="flex items-start gap-2 border-t border-gray-100 pt-3">
            <ShieldCheck className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
            <p className="text-[10px] text-gray-500 leading-relaxed">
              Participation and group load only. No individual answer, score or note is included, and no person is
              assessed in this pack. Group load shares appear only once {ledger?.min_group_size ?? 5} people have
              checked in. Source: Curiosity Led daily check-ins, staff assignments and the tenant's own
              seat-economics assumptions, read on {new Date().toISOString().slice(0, 10)}.
              {measured.length ? ` ${measured.length} intervention${measured.length === 1 ? "" : "s"} measurable.` : ""}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}