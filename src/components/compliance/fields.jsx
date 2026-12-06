import React from "react";
import { cn } from "@/lib/utils";

export function Field({ label, hint, children, className }) {
  // A div rather than a label: several fields hold chips and buttons, and an
  // implicit label would forward those clicks to the first control inside.
  return (
    <div className={cn("block", className)}>
      <span className="mb-1 block text-[12px] font-semibold text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] leading-snug text-gray-500">{hint}</span>}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] text-gray-900 placeholder:text-gray-400 focus:border-[#0202ff] focus:outline-none focus:ring-2 focus:ring-[#0202ff]/15";

export function TextInput(props) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function TextArea({ rows = 3, ...props }) {
  return <textarea rows={rows} {...props} className={cn(inputClass, "resize-y leading-relaxed", props.className)} />;
}

export function SelectInput({ options = [], placeholder, className, ...props }) {
  return (
    <select {...props} className={cn(inputClass, "pr-8", className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** Chips plus a grouped native select for adding a reference. */
export function RefPicker({ value = [], onChange, groups = [], placeholder = "Add a reference…" }) {
  const labelFor = (val) => {
    for (const group of groups) {
      const found = group.options.find((option) => option.value === val);
      if (found) return found.chipLabel || found.label;
    }
    return val;
  };

  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] font-medium text-gray-700"
            >
              {labelFor(item)}
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v !== item))}
                className="text-gray-400 hover:text-rose-600"
                aria-label={`Remove ${labelFor(item)}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <select
        value=""
        onChange={(event) => {
          const next = event.target.value;
          if (next && !value.includes(next)) onChange([...value, next]);
        }}
        className={cn(inputClass, "pr-8")}
      >
        <option value="">{placeholder}</option>
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

/**
 * Editor for an array of small objects (systems, data categories, assumptions…).
 * Rows are added and removed in place; nothing is inferred for a blank field.
 */
export function ListEditor({ items = [], onChange, fields = [], addLabel = "Add row", blank = {} }) {
  const list = Array.isArray(items) ? items : [];
  const update = (index, key, value) =>
    onChange(list.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  return (
    <div className="space-y-2">
      {list.map((item, index) => (
        <div key={index} className="rounded-lg border border-gray-200 bg-gray-50/60 p-2.5">
          <div className="grid gap-2 sm:grid-cols-2">
            {fields.map((field) => (
              <Field
                key={field.key}
                label={field.label}
                className={field.wide ? "sm:col-span-2" : undefined}
              >
                {field.type === "textarea" ? (
                  <TextArea
                    rows={2}
                    value={item[field.key] || ""}
                    onChange={(event) => update(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                  />
                ) : field.type === "select" ? (
                  <SelectInput
                    value={item[field.key] || ""}
                    onChange={(event) => update(index, field.key, event.target.value)}
                    options={field.options || []}
                    placeholder={field.placeholder || "Select…"}
                  />
                ) : (
                  <TextInput
                    value={item[field.key] || ""}
                    onChange={(event) => update(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                  />
                )}
              </Field>
            ))}
          </div>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => onChange(list.filter((_, i) => i !== index))}
              className="text-[11.5px] font-semibold text-gray-500 hover:text-rose-600"
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...list, { ...blank }])}
        className="rounded-lg border border-dashed border-gray-300 px-3 py-1.5 text-[12px] font-semibold text-gray-600 hover:border-gray-400 hover:text-gray-900"
      >
        + {addLabel}
      </button>
    </div>
  );
}