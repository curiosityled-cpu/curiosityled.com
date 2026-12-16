import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CopyBlock({ text, label = "Copy", className = "" }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setCopied(false);
    }
  };

  return (
    <div className={`relative rounded-xl border border-[#e4e1da] bg-[#fbfaf7] ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-[#e4e1da] px-4 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6c727f]">
          {label}
        </span>
        <Button size="sm" variant="ghost" onClick={handleCopy} className="h-7 gap-1.5 text-xs">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap break-words px-4 py-4 text-[13px] leading-relaxed text-[#3b414d]">
        {text}
      </pre>
    </div>
  );
}