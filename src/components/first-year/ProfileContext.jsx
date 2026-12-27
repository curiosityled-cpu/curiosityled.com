import React from "react";

export default function ProfileContext({ profile }) {
  return (
    <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 md:p-8">
      <div className="grid gap-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
            Who this is
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-stone-700">{profile.who}</p>
        </div>
        <div className="md:border-l md:border-stone-200 md:pl-8">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
            What the year is really about
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-stone-700">{profile.about}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-3 border-t border-stone-200 pt-6 md:grid-cols-3">
        {profile.anchors.map((anchor) => (
          <div key={anchor.stat} className="rounded-xl bg-stone-50 p-4">
            <p className="text-sm font-bold text-stone-900">{anchor.stat}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-stone-600">{anchor.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}