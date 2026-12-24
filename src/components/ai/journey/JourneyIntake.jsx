import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, Paperclip, XCircle, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";

const HOURS = [1, 2, 3, 5];

/**
 * The intake: what the person wants to get better at, how much time they really
 * have, and any material Atreus should read first. Nothing is proposed until
 * they ask for it.
 */
export default function JourneyIntake({ onGenerate, busy, error }) {
  const [goal, setGoal] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(2);
  const [file, setFile] = useState(null);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const handleFile = async (event) => {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: chosen });
      setFile({ name: chosen.name, file_uri });
      setLink("");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const source = file
    ? { kind: "file", name: file.name, file_uri: file.file_uri }
    : link.trim()
      ? { kind: "link", url: link.trim() }
      : null;

  const ready = goal.trim().length >= 12 && !busy && !uploading;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-2xl space-y-5">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Let's build your journey</h3>
          <p className="mt-1 text-sm text-gray-600">
            Tell me what you want to get better at. I'll shape it around your own library, and
            you'll see every step before anything is added to your development.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-900">
            What are you trying to change?
          </label>
          <Textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={5}
            placeholder="I keep taking work back from my team instead of coaching them through it, and I want to stop being the bottleneck."
            className="resize-none text-sm"
            disabled={busy}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-900">
            Time you can actually give each week
          </label>
          <div className="flex flex-wrap gap-2">
            {HOURS.map((hours) => (
              <button
                key={hours}
                type="button"
                onClick={() => setWeeklyHours(hours)}
                disabled={busy}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  weeklyHours === hours
                    ? "border-transparent bg-[#0202ff] text-white"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {hours} {hours === 1 ? "hour" : "hours"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-900">
            Anything I should read first? <span className="font-normal text-gray-500">(optional)</span>
          </label>

          {file ? (
            <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm">
              <Paperclip className="h-4 w-4 text-blue-600" />
              <span className="flex-1 truncate text-blue-900">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} className="text-blue-600 hover:text-blue-800">
                <XCircle className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.epub,.docx,.txt,.md"
                onChange={handleFile}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || busy}
                className="sm:w-auto"
              >
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Paperclip className="mr-2 h-4 w-4" />}
                Upload a resource
              </Button>
              <Input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="or paste a link"
                disabled={busy}
                className="flex-1 text-sm"
              />
            </div>
          )}
          <p className="mt-1.5 text-xs text-gray-500">
            A book, a framework, a course outline. I'll build the journey around what's actually in it.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </div>
        )}

        <Button
          onClick={() => onGenerate({ goal: goal.trim(), weeklyHours, source })}
          disabled={!ready}
          className="w-full text-white"
          style={{ backgroundColor: "#0202ff" }}
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Shaping your journey…
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Propose a journey
            </>
          )}
        </Button>
      </div>
    </div>
  );
}