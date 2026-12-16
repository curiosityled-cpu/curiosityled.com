import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, Link2Off, AlertCircle } from "lucide-react";

const LOGO_URL =
  "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69b887847_CuriosityLedIcon_20241030_085533_0000.png";

const isEditorPreview = () =>
  typeof window !== "undefined" &&
  (window.self !== window.top || /^preview(-sandbox)?--/.test(window.location.hostname));

export default function Unsubscribe() {
  const [status, setStatus] = useState("loading"); // loading | done | invalid | error
  const [preview, setPreview] = useState(false);
  const [token, setToken] = useState(null);

  const sendUnsubscribe = async (value) => {
    setStatus("loading");
    try {
      const res = await fetch("/api/app-emails/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: value }),
      });
      if (res.ok) setStatus("done");
      else if (res.status === 400) setStatus("invalid");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("token");
    const inPreview = isEditorPreview();
    setPreview(inPreview);

    if (!fromLink) {
      // Inside the editor the owner should see the real page, not an error,
      // and nothing is sent without a token.
      setStatus(inPreview ? "done" : "invalid");
      return;
    }
    setToken(fromLink);
    sendUnsubscribe(fromLink);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-sm p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-8">
          <img src={LOGO_URL} alt="Curiosity Led" className="w-9 h-9 rounded-lg" />
          <span className="text-base font-bold tracking-tight">Curiosity Led</span>
        </div>

        {status === "loading" && (
          <div className="flex items-center gap-3 text-muted-foreground py-6">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Updating your email preferences…</span>
          </div>
        )}

        {status === "done" && (
          <div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" style={{ color: "#0202ff" }} />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">You're unsubscribed</h1>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  You won't receive any more marketing emails from Curiosity Led. Transactional
                  emails, like receipts and password resets, will still arrive when they're needed.
                </p>
              </div>
            </div>
            {preview && (
              <p className="mt-6 text-[11px] uppercase tracking-wider text-muted-foreground">
                Preview
              </p>
            )}
          </div>
        )}

        {status === "invalid" && (
          <div className="flex items-start gap-3">
            <Link2Off className="w-6 h-6 shrink-0 mt-0.5 text-muted-foreground" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">This link isn't valid</h1>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                The unsubscribe link may have expired or been copied incompletely. Use the link
                from the bottom of the email you received, or reply to that email and we'll take
                care of it.
              </p>
            </div>
          </div>
        )}

        {status === "error" && (
          <div>
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 shrink-0 mt-0.5 text-muted-foreground" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  We couldn't update your preferences just now. Please try again.
                </p>
              </div>
            </div>
            <Button
              className="mt-6 text-white"
              style={{ backgroundColor: "#0202ff" }}
              onClick={() => sendUnsubscribe(token)}
            >
              Try again
            </Button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-border">
          <a
            href="/"
            className="text-sm font-medium hover:underline"
            style={{ color: "#0202ff" }}
          >
            Back to Curiosity Led
          </a>
        </div>
      </div>
    </div>
  );
}