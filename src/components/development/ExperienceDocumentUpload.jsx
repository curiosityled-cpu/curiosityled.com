import React, { useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { DOCUMENT_ACCEPT, isDocumentFile, formatFileSize, resolveFileUri } from "@/lib/resourceFile";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";

/**
 * Attaches supporting documents to a development experience: briefs, agendas,
 * certificates, notes. Files are stored privately, and a short-lived link is
 * minted only when someone opens one.
 */
export default function ExperienceDocumentUpload({ value = [], onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [openingIndex, setOpeningIndex] = useState(null);

  const handleFiles = async (files) => {
    const chosen = Array.from(files || []);
    if (chosen.length === 0) return;
    const valid = chosen.filter(isDocumentFile);
    if (valid.length === 0) {
      toast.error("Please choose a document file");
      return;
    }
    if (valid.length !== chosen.length) {
      toast.error("Only documents can be attached. Videos and images were skipped.");
    }

    setUploading(true);
    try {
      const uploaded = [];
      for (const file of valid) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        uploaded.push({
          name: file.name,
          file_uri,
          size: file.size,
          uploaded_at: new Date().toISOString(),
        });
      }
      onChange([...value, ...uploaded]);
    } catch (err) {
      console.error("Experience document upload error:", err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const openDocument = async (doc, index) => {
    setOpeningIndex(index);
    try {
      const url = await resolveFileUri(doc.file_uri);
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        toast.error("This file could not be opened.");
      }
    } finally {
      setOpeningIndex(null);
    }
  };

  const removeDocument = (index) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">
        Documents <span className="text-gray-400 font-normal">(optional)</span>
      </label>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={DOCUMENT_ACCEPT}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="w-full border-dashed border-gray-300 text-gray-600 hover:border-indigo-300 hover:text-indigo-700"
      >
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            Uploading…
          </>
        ) : (
          <>
            <Paperclip className="w-4 h-4 mr-1.5" />
            Attach a document
          </>
        )}
      </Button>

      {value.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {value.map((doc, index) => (
            <li
              key={`${doc.file_uri}-${index}`}
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              <button
                type="button"
                onClick={() => openDocument(doc, index)}
                className="flex-1 min-w-0 text-left text-xs text-gray-700 hover:text-indigo-700 truncate"
                title={doc.name}
              >
                {doc.name || "Document"}
                {openingIndex === index && <Loader2 className="w-3 h-3 inline ml-1 animate-spin" />}
              </button>
              {doc.size ? (
                <span className="text-[11px] text-gray-400 flex-shrink-0">{formatFileSize(doc.size)}</span>
              ) : null}
              <button
                type="button"
                onClick={() => removeDocument(index)}
                className="text-gray-400 hover:text-red-500 flex-shrink-0"
                aria-label={`Remove ${doc.name || "document"}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-[11px] text-gray-400">
        PDFs, Word, PowerPoint, Excel, text and CSV files. Stored privately, opened by link.
      </p>
    </div>
  );
}