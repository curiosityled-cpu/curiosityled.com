import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function FirstYearHero() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Curiosity Led
        </Link>
        <Link
          to="/explore"
          className="text-sm font-medium text-[#0202ff] transition-opacity hover:opacity-70"
        >
          See the product walkthrough
        </Link>
      </div>

      <div className="mx-auto w-full max-w-6xl px-5 pb-14 pt-8 md:px-8 md:pb-20 md:pt-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500">
          Demo · First-year journey maps
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] tracking-tight text-stone-900 md:text-5xl">
          The first year is where new managers are lost.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-stone-600 md:text-lg">
          Three new managers, one year each. Every milestone says who owns it, what
          Curiosity Led genuinely delivers or tracks, and what evidence closes it —
          including the parts that belong to HR, clinical education or the client.
        </p>
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-stone-500">
          Built from published guidance and shaped into an illustrative demo map. It is
          not a client's own onboarding policy, and it never claims a task the platform
          cannot perform.
        </p>
      </div>
    </header>
  );
}