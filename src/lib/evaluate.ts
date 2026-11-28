// Recitation match: compares a speech-recognition transcript with the reference
// text word by word. This measures what the recogniser heard, NOT pronunciation.

export type WordStatus = "matched" | "variant" | "close" | "substituted" | "missing";
export type WordResult = { ref: string; status: WordStatus; heard?: string };
export type Extra = { word: string; kind: "repeated" | "out-of-order" | "extra" };
export type Evaluation = {
  words: WordResult[];
  extras: Extra[];
  score: number; // 0–100
  completed: boolean; // last word was recognised
  skippedPhrase: boolean; // 2+ consecutive words missing
};

const isDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);

/** Strict form: only removes encoding noise (punctuation, nukta, chandrabindu, ZW joiners). */
function strict(w: string) {
  return w
    .normalize("NFC")
    .replace(/[‌‍़]/g, "")
    .replace(/ँ/g, "ं")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{M}]/gu, "");
}

/**
 * Loose form: folds spelling differences that are the same word in Awadhi vs Hindi
 * (ब/व, श/स, बन्दन/बंदन, long/short i and u) or in casual Roman spelling (ee/i, sh/s).
 */
function loose(w: string) {
  const s = strict(w);
  if (isDevanagari(s)) {
    return s
      .replace(/व/g, "ब")
      .replace(/[शष]/g, "स")
      .replace(/ण/g, "न")
      .replace(/[ङञणनम]्(?=[क-ह])/g, "ं")
      .replace(/ी/g, "ि")
      .replace(/ू/g, "ु")
      .replace(/ॉ/g, "ा");
  }
  return s
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/aa/g, "a")
    .replace(/w/g, "v")
    .replace(/sh/g, "s")
    .replace(/a$/, "");
}

function levenshtein(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function compare(ref: string, heard: string): { status: WordStatus; sim: number } {
  if (strict(ref) === strict(heard)) return { status: "matched", sim: 1 };
  const a = loose(ref), b = loose(heard);
  if (a === b) return { status: "variant", sim: 1 };
  const sim = 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1);
  return { status: sim >= 0.6 ? "close" : "substituted", sim };
}

const credit = (s: WordStatus) => (s === "matched" || s === "variant" ? 1 : s === "close" ? 0.5 : 0);

/**
 * Token-level alignment (edit distance that maximises similarity). Also allows one
 * reference word to match two heard words ("श्रीगुरु" ← "श्री गुरु") and vice versa.
 */
export function evaluate(refWords: string[], heardWords: string[]): Evaluation {
  const n = refWords.length, m = heardWords.length;
  type Cell = { score: number; op: string };
  const dp: Cell[][] = Array.from({ length: n + 1 }, () =>
    Array.from({ length: m + 1 }, () => ({ score: -Infinity, op: "" })),
  );
  dp[0][0] = { score: 0, op: "" };
  const pairScore = (r: string, h: string) => {
    const c = compare(r, h);
    return c.status === "substituted" ? 0 : c.sim;
  };
  // A re-heard reference word is a repeat, not a substitution: make skipping it cheap.
  const refSet = new Set(refWords.map(loose));
  const extraCost = heardWords.map((h) => (refSet.has(loose(h)) ? 0.0005 : 0.01));
  const relax = (i: number, j: number, score: number, op: string) => {
    if (score > dp[i][j].score) dp[i][j] = { score, op };
  };
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const s = dp[i][j].score;
      if (s === -Infinity) continue;
      if (i < n) relax(i + 1, j, s, "miss");
      if (j < m) relax(i, j + 1, s - extraCost[j], "extra");
      if (i < n && j < m) relax(i + 1, j + 1, s + pairScore(refWords[i], heardWords[j]) - 0.001, "pair");
      if (i < n && j + 1 < m)
        relax(i + 1, j + 2, s + pairScore(refWords[i], heardWords[j] + heardWords[j + 1]) - 0.002, "split");
      if (i + 1 < n && j < m)
        relax(i + 2, j + 1, s + 2 * pairScore(refWords[i] + refWords[i + 1], heardWords[j]) - 0.002, "join");
    }
  }

  const out: WordResult[] = [];
  const extraWords: string[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    const op = dp[i][j].op;
    if (op === "miss") {
      out.unshift({ ref: refWords[--i], status: "missing" });
    } else if (op === "extra") {
      extraWords.unshift(heardWords[--j]);
    } else if (op === "pair") {
      const r = refWords[--i], h = heardWords[--j];
      out.unshift({ ref: r, heard: h, status: compare(r, h).status });
    } else if (op === "split") {
      const r = refWords[--i], h = heardWords[j - 2] + " " + heardWords[j - 1];
      j -= 2;
      out.unshift({ ref: r, heard: h, status: compare(r, h.replace(" ", "")).status });
    } else {
      const r1 = refWords[i - 2], r2 = refWords[i - 1], h = heardWords[--j];
      i -= 2;
      const status = compare(r1 + r2, h).status;
      out.unshift({ ref: r1, heard: h, status }, { ref: r2, heard: h, status });
    }
  }

  const missingLoose = new Set(out.filter((w) => w.status === "missing").map((w) => loose(w.ref)));
  const extras: Extra[] = extraWords.map((word) => ({
    word,
    kind: missingLoose.has(loose(word)) ? "out-of-order" : refSet.has(loose(word)) ? "repeated" : "extra",
  }));

  const score = n ? Math.round((100 * out.reduce((a, w) => a + credit(w.status), 0)) / n) : 0;
  const last = out[out.length - 1];
  const skippedPhrase = out.some((w, k) => w.status === "missing" && out[k + 1]?.status === "missing");
  return { words: out, extras, score, completed: !!last && credit(last.status) > 0, skippedPhrase };
}

/** Pick the reference script that matches the transcript (hi-IN gives Devanagari). */
export const transcriptIsDevanagari = isDevanagari;
