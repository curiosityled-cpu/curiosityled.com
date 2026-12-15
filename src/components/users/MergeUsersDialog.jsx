import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Merge, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

const labelOf = (u) => `${u.full_name || u.display_name || u.email} — ${u.email}`;

/**
 * MergeUsersDialog — folds one person's duplicate account into the account
 * being kept. Everything the duplicate owns moves across, and the duplicate is
 * suspended with a note of where it went.
 */
export default function MergeUsersDialog({ open, onOpenChange, users = [], onMerged }) {
  const [keepId, setKeepId] = useState("");
  const [mergeId, setMergeId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) {
      setKeepId("");
      setMergeId("");
      setError(null);
    }
  }, [open]);

  const sorted = [...users].sort((a, b) =>
    (a.full_name || a.email || "").localeCompare(b.full_name || b.email || "")
  );
  const kept = users.find((u) => u.id === keepId);
  const merged = users.find((u) => u.id === mergeId);

  const handleMerge = async () => {
    if (!keepId || !mergeId) {
      setError("Choose both accounts.");
      return;
    }
    if (keepId === mergeId) {
      setError("Choose two different accounts.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const resp = await base44.functions.invoke("mergeUsers", {
        primary_user_id: keepId,
        duplicate_user_id: mergeId,
      });
      if (resp.data?.error || resp.data?.success === false) {
        throw new Error(resp.data.error || "Merge failed");
      }
      toast.success(
        `Merged into ${resp.data.mergedInto} — ${resp.data.totalMoved} records moved`
      );
      onOpenChange(false);
      onMerged?.();
    } catch (e) {
      setError(e.message || "Merge failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="w-4 h-4" /> Merge users
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            When the same person has two accounts, merge the second into the one they
            should keep. Their records, clients and customer assignments move across,
            and the second account is suspended.
          </p>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Account to keep</Label>
            <Select value={keepId || undefined} onValueChange={setKeepId}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Choose the account to keep" />
              </SelectTrigger>
              <SelectContent>
                {sorted.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {labelOf(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Account to merge in</Label>
            <Select value={mergeId || undefined} onValueChange={setMergeId}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Choose the duplicate account" />
              </SelectTrigger>
              <SelectContent>
                {sorted
                  .filter((u) => u.id !== keepId)
                  .map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {labelOf(u)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {kept && merged && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-600">
              <p>
                <span className="font-medium text-gray-900">{merged.email}</span> will be
                merged into{" "}
                <span className="font-medium text-gray-900">{kept.email}</span>.
              </p>
              <p className="mt-1">
                {merged.email} is suspended afterwards and cannot sign in. Its records are
                not lost — they now belong to {kept.email}.
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleMerge}
            disabled={saving || !keepId || !mergeId}
            className="bg-[#0202ff] hover:bg-[#0101dd]"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Merge accounts"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}