/**
 * CheckInHistory — daily check-in history for the current user and their team,
 * shown as a per-person day-by-day timeline over the org's retroactive lookback
 * window. Completed days show scores; missing days show an "Add check-in"
 * button so the user can backfill for themselves or a direct report.
 *
 * "Everyone" filter keeps the grouped completed-check-in list.
 */
import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Filter } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RetroactiveCheckInCard from "@/components/checkin/RetroactiveCheckInCard";
import { actingAsPayload, impersonatedEmail } from "@/lib/impersonation";
import IndividualCheckIns from "@/components/checkin/insights/IndividualCheckIns";
import CheckInCalendar from "./CheckInCalendar";

export default function CheckInHistory({ user }) {
  const activeClientId = useActiveClientId();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Unset means "your own days". A manager can switch the person filter to a
  // direct report or to everyone in scope — the history itself opens on you.
  const [filter, setFilter] = useState(null);
  const [lookback, setLookback] = useState(7);
  const [editor, setEditor] = useState(null); // { kind: 'edit'|'add', record?, date?, targetEmail?, targetName? }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("getCheckInHistory", {
        ...actingAsPayload(),
        // The organisation the header names. Without it the function falls back
        // to the person's home client, so switching client would leave this
        // screen showing the previous organisation.
        ...(activeClientId ? { client_id: activeClientId } : {}),
      });
      const d = res?.data || res;
      setData(d);
    } catch (e) {
      setError(e.message || "Could not load check-in history");
    } finally {
      setLoading(false);
    }
  }, [activeClientId]);

  useEffect(() => {
    load();
  }, [load]);

  // Load org retroactive lookback window
  useEffect(() => {
    const clientId = activeClientId;
    if (!clientId) return;
    base44.entities.Client.get(clientId)
      .then((c) => {
        const lb = c?.settings?.check_in_config?.retroactive_lookback_days;
        if (typeof lb === "number") setLookback(lb);
      })
      .catch(() => {});
  }, [user, activeClientId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#0202ff]" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-4 text-sm text-red-600">{error}</CardContent>
      </Card>
    );
  }

  const checkIns = data?.check_ins || [];
  const teamMembers = data?.team_members || [];
  const isManager = data?.is_manager || teamMembers.length > 0;
  const myEmail = (user?.email || "").toLowerCase();
  const myName =
    user?.data?.display_name || user?.full_name || user?.email || "you";

  const activeFilter = filter || user?.email || "all";

  const isSelfFilter =
    activeFilter === "all" ? false : activeFilter.toLowerCase() === myEmail;
  const personName =
    activeFilter === "all"
      ? ""
      : isSelfFilter
        ? myName
        : teamMembers.find(
            (m) => m.email.toLowerCase() === activeFilter.toLowerCase()
          )?.name || activeFilter;

  const notesSubject =
    activeFilter && activeFilter !== "all"
      ? { email: activeFilter, name: personName }
      : null;

  // While proxying, the person's record is owner-only and this browser holds the
  // administrator's token, so every save goes through the server function with
  // the proxied person as its target.
  const proxiedEmail = impersonatedEmail();

  const openAdd = (date, email, name) => {
    // "Everyone" is a reading, not a person: a capture from it falls back to
    // the viewer's own day rather than an unnamed target.
    const target = email || activeFilter;
    const resolved = target === "all" ? proxiedEmail : target;
    setEditor({
      kind: "add",
      date,
      targetEmail: resolved || undefined,
      targetName: resolved ? name || personName : undefined,
    });
  };
  // A day that is not the viewer's own opens against that person, so the save
  // goes through the reporting-tree writer instead of their own record.
  const openEdit = (record) => {
    const owner = String(record?.owner_email || record?.user_email || "").toLowerCase();
    const isMine = !owner || owner === myEmail;
    const target = isMine ? proxiedEmail : record.owner_email || record.user_email;
    setEditor({
      kind: "edit",
      record,
      targetEmail: target || undefined,
      targetName: target ? (isMine ? myName : record.owner_name || target) : undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-semibold text-gray-900">Check-In History</h3>
          <p className="text-xs text-gray-500">
            {isManager
              ? "Your daily check-ins — switch person to read or capture a day for your team"
              : "Your daily check-in history — backfill any missed day"}
          </p>
        </div>
        {isManager && (
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-gray-400" />
            <Select value={activeFilter} onValueChange={setFilter}>
              <SelectTrigger className="w-52 h-8 text-xs">
                <SelectValue placeholder="Filter by person…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Everyone (incl. me)</SelectItem>
                <SelectItem value={user?.email || "me"}>Just me</SelectItem>
                {teamMembers.map((m) => (
                  <SelectItem key={m.email} value={m.email}>
                    {m.name || m.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <CheckInCalendar
        filter={activeFilter}
        checkIns={checkIns}
        teamMembers={teamMembers}
        myEmail={myEmail}
        myName={myName}
        lookback={lookback}
        onAdd={openAdd}
        onEdit={openEdit}
      />

      <Dialog open={!!editor} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader className="sr-only">
            <DialogTitle>
              {editor?.kind === "edit" ? "Edit check-in" : "Add check-in"}
            </DialogTitle>
          </DialogHeader>
          {editor?.kind === "edit" && (
            <RetroactiveCheckInCard
              initialDate={editor.record.check_in_date}
              initialType={editor.record.check_in_type || "morning"}
              editMode
              initialRecord={editor.record}
              targetEmail={editor.targetEmail}
              targetName={editor.targetName}
              actingAsEmail={proxiedEmail || undefined}
              onSaved={() => {
                setEditor(null);
                load();
              }}
              onCancel={() => setEditor(null)}
            />
          )}
          {editor?.kind === "add" && (
            <RetroactiveCheckInCard
              initialDate={editor.date}
              initialType="morning"
              targetEmail={editor.targetEmail}
              targetName={editor.targetName}
              actingAsEmail={proxiedEmail || undefined}
              onSaved={() => {
                setEditor(null);
                load();
              }}
              onCancel={() => setEditor(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {notesSubject && <IndividualCheckIns viewer={user} subject={notesSubject} />}
    </div>
  );
}