"use client";
import Link from "next/link";
import { EMBLEMS, type EmblemName } from "@/components/Emblems";
import { Ring } from "@/components/GoalRing";
import { StreakCelebration } from "@/components/StreakCelebration";
import { CheckIcon, DiyaIcon, LockIcon } from "@/components/Icons";
import { InvocationArt, Lotus, Sanjeevani, TempleArt, TempleBell } from "@/components/Scenery";
import { text, verseLabel } from "@/lib/content";
import { pathStates, STATUS_LABEL, useProgress, type PathState } from "@/lib/progress";
import { nextStep } from "@/lib/suggest";

// Gentle zig-zag so the path reads as a journey rather than a list.
const OFFSETS = [0, 52, 76, 52, 0, -52, -76, -52];
const SCENERY = [Sanjeevani, TempleBell, Lotus];
const done = (s: PathState) => s.status === "completed" || s.status === "needs-revision";

const SECTIONS = [
  { key: "opening", n: 1, title: "Opening Dohas", subtitle: "Invocation to the Guru and to Hanuman", color: "#b5543a", shadow: "#8e3f2a", Art: InvocationArt },
  { key: "chaupai", n: 2, title: "Chaupais", subtitle: "Hanuman's wisdom, strength and form", color: "#c97a2c", shadow: "#9a5a1c", Art: TempleArt },
] as const;

type Sec = (typeof SECTIONS)[number];

function Emblem({ name, className }: { name?: string; className?: string }) {
  const E = EMBLEMS[(name ?? "temple") as EmblemName] ?? EMBLEMS.temple;
  return <E className={className} accent="#fde7b0" />;
}

function NodeLink({ href, size, face, shadow, current, label, children }: { href: string; size: number; face: string; shadow: string; current?: boolean; label: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`node relative grid place-items-center rounded-full ${current ? "pulse-ring" : ""}`}
      style={{ width: size, height: size, background: face, boxShadow: `0 7px 0 ${shadow}` }}
    >
      {children}
    </Link>
  );
}

function VerseNode({ s, current, sec }: { s: PathState; current: boolean; sec: Sec }) {
  const size = current ? 88 : 74;
  const learnt = done(s);
  const face = !s.unlocked ? "#e6dfd2" : s.status === "needs-revision" ? "#d9826b" : learnt ? "#c9a24f" : sec.color;
  const shadow = !s.unlocked ? "#cfc6b6" : s.status === "needs-revision" ? "#a85a46" : learnt ? "#9c7a35" : sec.shadow;
  return (
    <div className="relative flex flex-col items-center">
      {current && <span className="mb-2 animate-bounce rounded-xl border-2 border-line bg-card px-3 py-1 text-xs font-bold uppercase tracking-wide text-terracotta shadow-sm">{s.attempts ? "Continue" : "Start"}</span>}
      <span className="relative">
        {s.unlocked && !learnt && (
          <span className="pointer-events-none absolute -inset-2">
            <Ring value={s.progress} size={size + 16} stroke={5} color="var(--gold)" />
          </span>
        )}
        <NodeLink href={`/learn/${s.verse.id}`} size={size} face={face} shadow={shadow} current={current} label={`${verseLabel(s.verse)} — ${s.unlocked ? STATUS_LABEL[s.status] : "Locked"}`}>
          <Emblem name={s.verse.emblem} className={`${current ? "h-12 w-12" : "h-10 w-10"} ${s.unlocked ? "text-white" : "text-[#b3a893]"}`} />
          {!s.unlocked && <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-ivory bg-[#cfc6b6] text-white"><LockIcon className="h-3.5 w-3.5" /></span>}
          {learnt && <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-ivory bg-sage text-white"><CheckIcon className="h-4 w-4" /></span>}
        </NodeLink>
      </span>
      <p className={`mt-3 text-xs font-semibold ${s.unlocked ? "" : "text-muted"}`}>{verseLabel(s.verse)}</p>
    </div>
  );
}

function Checkpoint({ items, sec }: { items: PathState[]; sec: Sec }) {
  const ready = items.every((s) => s.unlocksNext);
  const cleared = items.every((s) => s.independent);
  const face = cleared ? "#c9a24f" : ready ? "#3f5f3b" : "#e6dfd2";
  const shadow = cleared ? "#9c7a35" : ready ? "#2c432a" : "#cfc6b6";
  // Ready: straight into the from-memory recitation. Not yet: straight to the verse still to finish.
  const href = ready
    ? `/recite?mode=recall&ids=${items.map((s) => s.verse.id).join(",")}`
    : `/learn/${items.find((s) => !s.unlocksNext)!.verse.id}`;
  return (
    <div className="relative flex flex-col items-center">
      <NodeLink href={href} size={96} face={face} shadow={shadow} label={`${sec.title} checkpoint — ${cleared ? "cleared" : ready ? "recite the section from memory" : "locked"}`}>
        <EMBLEMS.temple className={`h-14 w-14 ${ready ? "text-white" : "text-[#b3a893]"}`} accent="#fde7b0" />
        {!ready && <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-ivory bg-[#cfc6b6] text-white"><LockIcon className="h-3.5 w-3.5" /></span>}
      </NodeLink>
      <p className="mt-3 text-xs font-semibold">Checkpoint</p>
      <p className="text-[11px] text-muted">{cleared ? "Cleared" : ready ? "Recite this section from memory" : `Open every ${sec.key === "opening" ? "Doha" : "Chaupai"} first`}</p>
    </div>
  );
}

export default function Path() {
  const { attempts } = useProgress();
  const states = pathStates(attempts);
  const next = nextStep(attempts);
  const current = states.find((s) => s.unlocked && !done(s));
  const learnt = states.filter(done).length;
  let row = 0;

  return (
    <div className="space-y-8">
      <StreakCelebration continueHref={`/learn/${(current ?? states[0]).verse.id}`} />
      <div className="space-y-3">
        <div className="pb-1 text-center">
          <div className="flex items-center justify-center gap-3 text-gold" aria-hidden>
            <span className="h-px w-14 bg-gradient-to-r from-transparent to-gold" />
            <span className="text-[10px]">✦</span>
            <DiyaIcon className="h-6 w-6" />
            <span className="text-[10px]">✦</span>
            <span className="h-px w-14 bg-gradient-to-l from-transparent to-gold" />
          </div>
          <h1 lang="hi" className="title-deva text-[2.6rem] sm:text-6xl">{text.titleDevanagari}</h1>
          <p className="-mt-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-muted">Hanuman Chalisa · {text.author}</p>
        </div>
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">Your path</span>
          <span className="text-muted">{learnt}/{states.length} verses learnt</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-gradient-to-r from-saffron to-gold transition-all duration-700" style={{ width: `${Math.max(3, (100 * learnt) / states.length)}%` }} />
        </div>
        {next.action?.type === "open" && !["Start", "Continue"].includes(next.actionLabel ?? "") && (
          <Link href={next.action.href} className="card flex items-center gap-3 p-3 text-sm hover:border-gold">
            <span className="text-gold">✦</span>
            <span className="flex-1">{next.text}</span>
            <span className="font-bold text-terracotta">{next.actionLabel} →</span>
          </Link>
        )}
      </div>

      {SECTIONS.map((sec) => {
        const items = states.filter((s) => s.verse.group === sec.key);
        const secDone = items.filter(done).length;
        return (
          <section key={sec.key} className="space-y-8">
            <div className="relative overflow-hidden rounded-3xl p-5 text-ivory" style={{ background: sec.color, boxShadow: `0 6px 0 ${sec.shadow}` }}>
              <sec.Art className="absolute -right-2 bottom-0 h-24 w-36 opacity-95" />
              <p className="text-xs font-bold uppercase tracking-widest opacity-80">Section {sec.n}</p>
              <p className="text-xl font-bold">{sec.title}</p>
              <p className="max-w-[60%] text-xs opacity-85">{sec.subtitle}</p>
              <div className="mt-3 flex max-w-[55%] items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/20">
                  <div className="h-full rounded-full bg-[#fde7b0]" style={{ width: `${(100 * secDone) / items.length}%` }} />
                </div>
                <span className="text-xs font-semibold">{secDone}/{items.length}</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-9">
              {items.map((s) => {
                const r = row++;
                const off = OFFSETS[r % OFFSETS.length];
                const Scene = SCENERY[Math.floor(r / 4) % SCENERY.length];
                return (
                  <div key={s.verse.id} className="relative flex w-full justify-center">
                    {Math.abs(off) === 76 && (
                      <Scene className={`pointer-events-none absolute top-1/2 h-24 w-28 -translate-y-1/2 ${off > 0 ? "left-0" : "right-0"}`} />
                    )}
                    <div style={{ transform: `translateX(${off}px)` }}>
                      <VerseNode s={s} sec={sec} current={s === current} />
                    </div>
                  </div>
                );
              })}
              <div className="relative flex w-full justify-center">
                <Checkpoint items={items} sec={sec} />
              </div>
            </div>
          </section>
        );
      })}

      <div className="flex flex-col items-center gap-3 pb-6 pt-2 text-center">
        <div className="relative">
          <Sanjeevani className="h-28 w-36 opacity-40 grayscale" />
          <LockIcon className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-muted" />
        </div>
        <p className="text-sm font-semibold">Coming next</p>
        <p className="max-w-xs text-xs text-muted">
          Chaupais {states.filter((s) => s.verse.kind === "chaupai").length + 1}–{text.meta.totalChaupais} and the closing Doha.
        </p>
      </div>
    </div>
  );
}
