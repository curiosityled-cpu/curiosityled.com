import React from "react";
import { Link } from "react-router-dom";
import { CircleCheck, CircleAlert, CircleDashed, ArrowRight } from "lucide-react";

const STATE = {
  ready: { Icon: CircleCheck, className: "text-emerald-600", word: "Answered" },
  attention: { Icon: CircleAlert, className: "text-amber-600", word: "Needs work" },
  missing: { Icon: CircleDashed, className: "text-rose-600", word: "Missing" },
};

/**
 * The questions a SOC 2 auditor or ISO certification auditor opens with, each
 * answered straight from the registers so an unanswered one is visible.
 */
export default function AuditorQuestionList({ items }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-5 py-3.5">
        <h3 className="text-[14px] font-bold text-gray-900">What an auditor asks first</h3>
        <p className="mt-0.5 text-[12px] text-gray-500">
          Each line is answered from the registers. Anything not answered is a gap in the file.
        </p>
      </div>
      <ul className="divide-y divide-gray-100">
        {items.map((item) => {
          const state = STATE[item.state] || STATE.attention;
          const { Icon } = state;
          return (
            <li key={item.question}>
              <Link
                to={item.path}
                className="group flex items-start gap-3 px-5 py-3 transition-colors hover:bg-gray-50"
              >
                <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${state.className}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold leading-snug text-gray-900">{item.question}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-gray-500">{item.answer}</p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-1.5">
                  <span className={`text-[11px] font-semibold ${state.className}`}>{state.word}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-gray-300 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}