/**
 * ActHero — the masthead for each act.
 *
 * Same band as the app's Lead and Perform heroes: full-bleed image, bottom-
 * anchored date eyebrow, headline, supporting line, optional stat tiles.
 */
import React from "react";

const DEFAULT_IMAGE =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/741bf3823_generated_image.png";

export default function ActHero({ eyebrow, headline, sub, tiles = [], image = DEFAULT_IMAGE }) {
  return (
    <section className="relative mb-5 overflow-hidden rounded-2xl shadow-lg" style={{ minHeight: "210px" }}>
      <div className="absolute inset-0">
        <img src={image} alt="" className="h-full w-full object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/20" />

      <div className="relative z-10 flex min-h-[210px] flex-col justify-end px-6 py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">{eyebrow}</p>

        <h1 className="mt-1.5 max-w-[720px] text-[24px] font-extrabold leading-[1.08] tracking-[-0.02em] text-white sm:text-[32px]">
          {headline}
        </h1>
        {sub && (
          <p className="mt-2 max-w-[620px] text-[13px] leading-[1.55] text-white/75">{sub}</p>
        )}

        {tiles.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm">
                <p className="text-[9px] font-medium uppercase tracking-[0.1em] text-white/60">{tile.label}</p>
                <p className="mt-1 text-[18px] font-extrabold leading-none text-white">{tile.value}</p>
                {tile.hint && <p className="mt-1 text-[10px] leading-tight text-white/60">{tile.hint}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}