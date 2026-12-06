import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function RegisterTile({ icon: Icon, label, value, detail, path, tone = "gray" }) {
  const toneClass =
    tone === "attention"
      ? "text-rose-600 bg-rose-50"
      : tone === "ready"
        ? "text-emerald-600 bg-emerald-50"
        : "text-gray-500 bg-gray-50";

  return (
    <Link
      to={path}
      className="group flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 transition-all hover:border-gray-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <ChevronRight className="w-4 h-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-400" />
      </div>
      <div className="mt-3">
        <p className="text-[12px] font-medium text-gray-500">{label}</p>
        <p className="mt-0.5 text-[15px] font-bold leading-snug text-gray-900">{value}</p>
        {detail && <p className="mt-1 text-[11.5px] leading-snug text-gray-500">{detail}</p>}
      </div>
    </Link>
  );
}