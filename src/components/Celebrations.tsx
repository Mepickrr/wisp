import Link from "next/link";
import type { Celebration } from "@/lib/journey";

export function Celebrations({ items }: { items: Celebration[] }) {
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      {items.map((c, i) => (
        <div key={c.title} className="celebrate relative flex items-center gap-3 overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-r from-[#fbf0dc] to-[#fdf7ec] p-4" style={{ animationDelay: `${i * 120}ms` }}>
          <span className="relative text-2xl text-gold" aria-hidden>
            ✦
            <span className="sparkle absolute -right-2 -top-1 text-xs">✦</span>
            <span className="sparkle absolute -left-2 top-1 text-[10px]" style={{ animationDelay: "0.5s" }}>✦</span>
          </span>
          <div className="flex-1">
            <p className="font-semibold">{c.title}</p>
            {c.detail && <p className="text-sm text-muted">{c.detail}</p>}
          </div>
          {c.href && <Link href={c.href} className="btn btn-primary">{c.cta}</Link>}
        </div>
      ))}
    </div>
  );
}
