import React from "react";
import { motion } from "framer-motion";
import { LifeBuoy, MessageSquare, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import HelpChat from "./HelpChat";
import useHelpSession from "./useHelpSession";

/**
 * Help mode as it appears inside Atreus. Same conversation, same rules — but
 * answering questions about the app and running approved fixes rather than
 * coaching. Coaching is one click away.
 */
export default function HelpModePanel({ onExit, onClose }) {
  const help = useHelpSession();

  return (
    <motion.div
      initial={{ scale: 0.92, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.92, opacity: 0 }}
      className="fixed bottom-6 right-6 z-50 flex h-[600px] w-full max-w-[900px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl md:w-[900px]"
    >
      <div className="flex flex-shrink-0 items-center justify-between bg-primary px-3 py-3 md:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <LifeBuoy className="h-5 w-5 flex-shrink-0 text-primary-foreground md:h-6 md:w-6" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-primary-foreground md:text-base">
              Atreus · Help mode
            </h3>
            <p className="truncate text-[10px] text-primary-foreground/85 md:text-xs">
              Answers, approved fixes and support
            </p>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-0.5 md:gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onExit}
            className="h-8 gap-1.5 px-2 text-primary-foreground hover:bg-white/20"
            title="Back to coaching"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline text-xs">Coaching</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-primary-foreground hover:bg-white/20"
            title="Minimize"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <HelpChat
        context={help.context}
        ask={help.ask}
        confirmAction={help.confirmAction}
        escalate={help.escalate}
      />
    </motion.div>
  );
}