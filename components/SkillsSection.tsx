import React from "react";
import { GlassCard } from "./GlassCard";
import { skillGroups } from "@/lib/portfolio-data";

const ACCENT_DOT: Record<string, string> = {
  cyan: "bg-[#7C6FE8]",
  magenta: "bg-[#E25B38]",
  violet: "bg-[#5B8DEF]",
  gold: "bg-amber-500",
};

export function SkillsSection() {
  return (
    <section className="py-14 w-full" id="skills">
      <div className="eyebrow-tag mb-2">02 —— SKILLS</div>
      <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-3">
        Tools in my constellation
      </h2>
      <p className="text-muted text-base max-w-2xl mb-8 font-normal">
        A stack that spans product engineering, machine learning, and design —
        chosen to move fast without breaking craft.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {skillGroups.map((group) => (
          <GlassCard key={group.category} className="rounded-3xl p-7 shadow-glass-card">
            <div className="flex items-center gap-2 mb-6">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  ACCENT_DOT[group.accent] ?? "bg-[#7C6FE8]"
                }`}
              ></span>
              <h3 className="font-bold text-sm tracking-wide text-ink">
                {group.category}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {group.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-4 py-2 rounded-xl bg-white/70 border border-white text-xs font-semibold text-ink shadow-sm"
                >
                  {skill}
                </span>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}
