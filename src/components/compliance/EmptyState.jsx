import React from "react";

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-400">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-[14px] font-semibold text-gray-900">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-gray-500">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}