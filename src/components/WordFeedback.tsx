import type { Evaluation, WordStatus } from "@/lib/evaluate";

const STYLE: Record<WordStatus, string> = {
  matched: "bg-[#e7efe4] text-sage",
  variant: "bg-[#e7efe4] text-sage",
  close: "bg-[#f8ecd8] text-[#9a6418]",
  substituted: "bg-[#f6e3dd] text-terracotta",
  missing: "bg-[#f6e3dd] text-terracotta line-through decoration-1",
};
const NOTE: Record<WordStatus, string> = {
  matched: "Recognised",
  variant: "Recognised (spelling variant)",
  close: "Close — check this word",
  substituted: "Heard a different word",
  missing: "Not heard",
};

export function WordFeedback({ ev, transcript, source }: { ev: Evaluation; transcript: string; source: "speech" | "typed" }) {
  const ok = ev.words.filter((w) => w.status === "matched" || w.status === "variant").length;
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted">Recitation match</p>
          <p className="text-3xl font-semibold">{ev.score}%</p>
        </div>
        <p className="text-right text-sm text-muted">
          {ok} of {ev.words.length} words recognised
          {!ev.completed && <><br />Line not completed</>}
          {ev.skippedPhrase && <><br />A phrase was skipped</>}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {ev.words.map((w, i) => (
          <span key={i} title={NOTE[w.status] + (w.heard && w.status !== "matched" ? ` (heard "${w.heard}")` : "")} className={`deva rounded-lg px-2 py-0.5 text-lg ${STYLE[w.status]}`}>
            {w.ref}
            {w.heard && (w.status === "substituted" || w.status === "close") && <span className="ml-1 text-xs opacity-70">← {w.heard}</span>}
          </span>
        ))}
      </div>
      {ev.extras.length > 0 && (
        <p className="text-sm text-muted">
          Also heard:{" "}
          {ev.extras.map((x, i) => (
            <span key={i} className="deva mr-2">
              {x.word} <span className="text-xs">({x.kind === "out-of-order" ? "out of order" : x.kind})</span>
            </span>
          ))}
        </p>
      )}
      <p className="text-xs text-muted">
        {source === "typed" ? "Typed text (manual test input)" : "Transcript"}: <span className="deva">{transcript || "—"}</span>
        <br />
        This compares the words the browser recognised with the text. It does not grade pronunciation, and Hindi speech
        recognition can mishear Awadhi words.
      </p>
    </div>
  );
}
