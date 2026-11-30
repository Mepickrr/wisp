"use client";
import Link from "next/link";
import { DEFAULT_GOAL, journey } from "@/lib/journey";
import { useProgress } from "@/lib/progress";
import { Ring } from "./GoalRing";
import { DiyaIcon } from "./Icons";

export function HeaderStats() {
  const p = useProgress();
  const j = journey(p.attempts, p.goal ?? DEFAULT_GOAL);
  return (
    <Link href="/profile" className="flex items-center gap-3 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold" title="Your streak and today's goal">
      <span className="flex items-center gap-1" aria-label={`${j.streak}-day streak`}>
        <DiyaIcon className="h-5 w-5" lit={j.practisedToday} />
        <span className={j.practisedToday ? "text-terracotta" : "text-muted"}>{j.streak}</span>
      </span>
      <span className="flex items-center gap-1.5" aria-label={`Today: ${j.todayCount} of ${j.goal} recitations`}>
        <Ring value={j.todayCount / j.goal} size={20} stroke={3} color={j.goalMet ? "var(--sage)" : "var(--saffron)"} />
        <span className="text-muted">{Math.min(j.todayCount, j.goal)}/{j.goal}</span>
      </span>
    </Link>
  );
}
