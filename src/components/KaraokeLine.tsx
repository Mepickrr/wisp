import { words, type Line } from "@/lib/content";

/**
 * One line in Devanagari + Roman with the sung word highlighted in both scripts.
 * Words map 1:1 by index (the content file keeps the two scripts word-aligned).
 */
export function KaraokeLine({
  line,
  active = -1,
  hidden,
  size = "text-2xl sm:text-3xl",
}: {
  line: Line;
  active?: number;
  hidden?: (wi: number) => boolean;
  size?: string;
}) {
  const tone = (wi: number) =>
    active < 0 ? "" : wi === active ? "bg-saffron text-white" : wi < active ? "text-ink" : "text-muted/70";
  return (
    <>
      <p className={`deva ${size}`}>
        {words(line.devanagari).map((w, wi) => (
          <span key={wi} className={`mr-1 inline-block rounded-lg px-1 transition-colors duration-150 ${tone(wi)}`}>
            {hidden?.(wi) ? <span className="inline-block w-14 border-b-2 border-gold">&nbsp;</span> : w}
          </span>
        ))}
      </p>
      <p className="mt-1 text-sm text-muted">
        {words(line.roman).map((w, wi) => (
          <span key={wi} className={`mr-0.5 inline-block rounded px-1 transition-colors duration-150 ${wi === active ? "bg-saffron text-white" : ""}`}>
            {hidden?.(wi) ? "____" : w}
          </span>
        ))}
      </p>
    </>
  );
}
