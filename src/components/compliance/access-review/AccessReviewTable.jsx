import React from "react";
import { SelectInput, TextInput } from "@/components/compliance/fields";

const DECISIONS = [
  { value: "pending", label: "Undecided" },
  { value: "retain", label: "Retain" },
  { value: "reduce", label: "Reduce" },
  { value: "remove", label: "Remove" },
];

const roleLabel = (account) =>
  account.app_role || account.data?.app_role || (account.role === "admin" ? "App admin" : "—");

export default function AccessReviewTable({ accounts, decisions, onDecide }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="hidden gap-3 border-b border-gray-100 bg-gray-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 sm:grid sm:grid-cols-[1.4fr_1fr_140px_1.6fr]">
        <span>Account</span>
        <span>Role held</span>
        <span>Decision</span>
        <span>Why</span>
      </div>

      {accounts.map((account) => {
        const entry = decisions[account.email] || { decision: "pending", rationale: "" };
        return (
          <div
            key={account.email}
            className="grid gap-2 border-b border-gray-100 px-4 py-3 last:border-0 sm:grid-cols-[1.4fr_1fr_140px_1.6fr] sm:items-center sm:gap-3"
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-gray-900">
                {account.full_name || account.email}
              </p>
              <p className="truncate text-[11.5px] text-gray-500">{account.email}</p>
            </div>
            <span className="text-[12px] text-gray-700">{roleLabel(account)}</span>
            <SelectInput
              value={entry.decision}
              onChange={(event) => onDecide(account.email, { decision: event.target.value })}
              options={DECISIONS}
            />
            <TextInput
              value={entry.rationale}
              onChange={(event) => onDecide(account.email, { rationale: event.target.value })}
              placeholder="Why this access is still needed"
            />
          </div>
        );
      })}
    </div>
  );
}