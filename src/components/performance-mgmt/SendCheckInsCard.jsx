/**
 * SendCheckInsCard — send check-in cards to frontline staff (ICRoster) by hand.
 * Lives in Performance Manager > Check-Ins and 1:1s > Check-In > Check-In Settings.
 *
 * Supports bulk send to all eligible staff (morning/evening/both) and sending to
 * selected individuals. Scheduling — which days, what time, which check-ins — is
 * controlled by CheckInScheduleCard, which is the single source for automation.
 */
import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/components/useAuth";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Send, Loader2, UserCog, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { isHRAdminUser, fetchDirectReports } from "@/lib/checkInAccess";

export default function SendCheckInsCard({ user }) {
  const { user: authUser } = useAuth();
  const currentUser = user || authUser;
  // Org-wide sending is an HR action. Everyone else sends to the people who
  // report to them, and only to those people.
  const isHRAdmin = isHRAdminUser(currentUser);
  // Sends to the active client's roster, not the viewer's own organisation.
  const activeClientId = useActiveClientId();
  const clientId = activeClientId;

  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [checkInType, setCheckInType] = useState("morning");
  const [selectedIds, setSelectedIds] = useState([]);

  const loadData = useCallback(async () => {
    if (!clientId) {
      setRoster([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const icRows = await base44.entities.ICRoster.filter(
        { client_id: clientId, is_active: true, check_in_enabled: true },
        "-created_date",
        500
      ).catch(() => []);
      const rows = icRows || [];
      if (isHRAdmin) {
        setRoster(rows);
      } else {
        // A manager's list is their own staff: people on the roster whose
        // manager is this user, or who are listed as their subordinates.
        const directs = await fetchDirectReports(currentUser);
        const allowed = new Set(directs.map((d) => (d.email || "").toLowerCase()));
        setRoster(
          rows.filter(
            (ic) =>
              ic.manager_email === currentUser?.email ||
              allowed.has((ic.email || "").toLowerCase())
          )
        );
      }
    } catch {
      setRoster([]);
    } finally {
      setLoading(false);
    }
  }, [clientId, isHRAdmin, currentUser?.email]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSend = async (icIds = null, isIndividual = false) => {
    if (!clientId) {
      toast.error("No organization is associated with your account.");
      return;
    }
    if (isIndividual) {
      setSendingId(icIds[0]);
    } else {
      setSending(true);
    }
    try {
      const payload = {
        client_id: clientId,
        check_in_type: checkInType,
      };
      if (icIds && icIds.length > 0) {
        payload.ic_ids = icIds;
      }
      const res = await base44.functions.invoke("sendICCheckInCards", payload);
      const d = res?.data || res;
      const sentCount = (d.sent || 0) + (d.emailed || 0);
      const skipped = d.skipped_no_conversation || 0;
      const failed = d.failed || 0;
      const label = icIds && icIds.length > 0 ? `${icIds.length} staff` : "all staff";
      toast.success(
        `Sent ${sentCount} check-in(s) to ${label}` +
          (skipped ? ` · ${skipped} not connected to Teams` : "") +
          (failed ? ` · ${failed} failed` : "")
      );
      if (icIds && !isIndividual) setSelectedIds([]);
    } catch (e) {
      toast.error("Send failed: " + (e.message || ""));
    } finally {
      setSending(false);
      setSendingId(null);
    }
  };

  const toggleSelect = (icId) => {
    setSelectedIds((prev) =>
      prev.includes(icId) ? prev.filter((id) => id !== icId) : [...prev, icId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === roster.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(roster.map((ic) => ic.id));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Send className="w-4 h-4 text-[#0202ff]" />
              {isHRAdmin ? "Send check-ins to staff" : "Send check-ins to my team"}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
              {isHRAdmin
                ? "Send check-in cards to frontline staff via Teams or email now. Staff must be active with check-ins enabled to receive them. Scheduled sending is set in the check-in schedule above."
                : "Send check-in cards to the people who report to you. You can only send to your own staff."}
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            <UserCog className="w-3 h-3 mr-1" />
            {roster.length} eligible
          </Badge>
        </div>

        {roster.length === 0 && (
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              {isHRAdmin
                ? "No eligible staff. Add staff in User Management and ensure they are active with check-ins enabled."
                : "None of your staff are eligible yet. Staff must be on the roster, active, with check-ins enabled, and have you as their manager."}
            </span>
          </div>
        )}

        {/* Check-in type selector + bulk send */}
        <div className="rounded-lg border border-border p-3 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-foreground">Check-in type:</span>
              <Select value={checkInType} onValueChange={setCheckInType}>
                <SelectTrigger className="h-8 text-xs w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              size="sm"
              onClick={() => handleSend()}
              disabled={sending || roster.length === 0}
              className="bg-[#0202ff] hover:bg-[#0101dd] text-xs"
            >
              {sending ? (
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 mr-1" />
              )}
              {isHRAdmin ? "Send to all staff" : "Send to my team"}
            </Button>
          </div>
        </div>

        {/* Individual selection */}
        {roster.length > 0 && (
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">Send to individuals</span>
              <button
                onClick={toggleSelectAll}
                className="text-[11px] text-[#0202ff] hover:underline"
              >
                {selectedIds.length === roster.length ? "Clear all" : "Select all"}
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {roster.map((ic) => (
                <div
                  key={ic.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(ic.id)}
                    onChange={() => toggleSelect(ic.id)}
                    className="w-3.5 h-3.5 rounded border-gray-300 flex-shrink-0"
                  />
                  <span className="font-medium text-foreground flex-1 truncate">{ic.name}</span>
                  <span className="text-muted-foreground truncate hidden sm:inline">{ic.email}</span>
                  {ic.teams_conversation_id ? (
                    <span className="text-[10px] text-emerald-600 flex-shrink-0">Teams</span>
                  ) : (
                    <span className="text-[10px] text-amber-600 flex-shrink-0">Email</span>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSend([ic.id], true)}
                    disabled={sending || sendingId === ic.id}
                    className="h-6 px-2 text-[11px] flex-shrink-0"
                  >
                    {sendingId === ic.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Send className="w-3 h-3" />
                    )}
                    Send
                  </Button>
                </div>
              ))}
            </div>
            {selectedIds.length > 0 && (
              <Button
                size="sm"
                onClick={() => handleSend(selectedIds)}
                disabled={sending}
                className="w-full bg-[#0202ff] hover:bg-[#0101dd] text-xs"
              >
                {sending ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 mr-1" />
                )}
                Send to {selectedIds.length} selected
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}