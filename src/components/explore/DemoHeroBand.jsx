import React from "react";
import { Sparkles } from "lucide-react";

/**
 * DemoHeroBand — the demo's version of the app's own hero bands
 * (DynamicHeroHeader / PerformHero / DevHomeHeader): the same image, gradient,
 * date eyebrow, headline, status pill and right-aligned counts.
 */
export default function DemoHeroBand({
  image,
  eyebrow,
  headline,
  sub,
  pill,
  pillIcon: PillIcon = Sparkles,
  stats = [],
  tiles = [],
  children,
}) {
  return (
    <section
      className="relative mb-5 overflow-hidden rounded-2xl shadow-lg"
      style={{ minHeight: "210px" }}
    >
      <div
        className="absolute inset-0"
        style={{ animation: "hero-breathe 22s ease-in-out infinite" }}
      >
        <img src={image} alt="" className="h-full w-full object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/20" />

      <div className="relative z-10 flex min-h-[210px] flex-col justify-end px-6 py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
          {eyebrow}
        </p>

        <div className="mt-1.5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <h1 className="max-w-[620px] text-[26px] font-extrabold leading-[1.05] tracking-[-0.02em] text-white sm:text-[34px]">
              {headline}
            </h1>
            {sub && (
              <p className="mt-2 max-w-[520px] text-[13px] leading-[1.55] text-white/70">
                {sub}
              </p>
            )}
            {pill && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
                <PillIcon className="h-3 w-3 flex-shrink-0 text-amber-300" />
                {pill}
              </div>
            )}
          </div>

          {stats.length > 0 && (
            <div className="flex flex-shrink-0 items-end gap-5 pb-0.5">
              <dl className="flex items-end gap-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="text-right">
                    <dd className="text-[20px] font-extrabold leading-none text-white">
                      {stat.value}
                    </dd>
                    <dt className="mt-1 text-[9px] font-medium uppercase tracking-[0.1em] text-white/60">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {tiles.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm"
              >
                <p className="text-[9px] font-medium uppercase tracking-[0.1em] text-white/60">
                  {tile.label}
                </p>
                <p className="mt-1 text-[18px] font-extrabold leading-none text-white">
                  {tile.value}
                </p>
                {tile.hint && (
                  <p className="mt-1 text-[10px] leading-tight text-white/60">{tile.hint}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {children}
      </div>
    </section>
  );
}