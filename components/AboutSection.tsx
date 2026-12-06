import React from "react";
import { GlassCard } from "./GlassCard";
import { about } from "@/lib/portfolio-data";

export function AboutSection() {
  return (
    <section className="py-14 w-full" id="about">
      <div className="eyebrow-tag mb-2">01 —— ABOUT</div>
      <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-8">
        A signal across disciplines
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Paragraph Card */}
        <GlassCard className="lg:col-span-6 rounded-3xl p-7 sm:p-9 flex flex-col justify-between shadow-glass-card">
          <div>
            <p className="text-muted leading-relaxed text-base sm:text-lg mb-6 font-normal">
              {about.intro}
            </p>
            <p className="text-muted leading-relaxed text-base sm:text-lg font-normal">
              {about.detail}
            </p>
          </div>
          <div className="pt-6 mt-6 border-t border-white/60 flex items-center gap-2 text-xs font-semibold text-[#7C6FE8]">
            <span>Curious, iterative, impact-driven.</span>
          </div>
        </GlassCard>

        {/* Right Stat Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {about.stats.map((stat, idx) => {
            const spanFull =
              about.stats.length % 2 === 1 && idx === about.stats.length - 1;
            return (
              <GlassCard
                key={stat.label}
                className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-center shadow-glass-card ${
                  spanFull ? "sm:col-span-2" : ""
                }`}
              >
                <div className="text-4xl sm:text-5xl font-black text-ink tracking-tight mb-2">
                  {stat.value}
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted">
                  {stat.label}
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
