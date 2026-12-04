import type { Rec, Status, Zone } from "./types";

export const LIMIT = 108;
export const TARGET: Record<Zone, number> = { G: 74, PL: 34 };
export const PRICE_MAX = 32;
export const THRESHOLD = 78;
export const ROLE_BAND = [60, 70] as const;

export const isCore = (r: { status: Status }) => r.status === "OWNED" || r.status === "WANT";
export const isPhysical = (r: { status: Status }) => r.status === "OWNED" || r.status === "PLUS_A" || r.status === "PLUS_B";

export const norm = (s: string) =>
  (s ?? "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");

// Szara strefa (reguła 4): wytwórnie tłoczące nagrania z domeny publicznej.
const GREY: [RegExp, string][] = [
  [/\bdol\b/, "DOL"], [/\bwax ?time\b/, "WaxTime"], [/\bdoxy\b/, "Doxy"],
  [/\bpan am\b/, "Pan Am"], [/\bnot now\b/, "Not Now Music"], [/\bjazz wax\b/, "Jazz Wax"],
];
export const greyLabel = (label: string) => GREY.find(([re]) => re.test(norm(label)))?.[1] ?? null;

// Wytwórnie polskie: dla nich obowiązuje zakup w Polsce lub na Discogs (reguła geografii wg wytwórni).
const PL_LABELS = ["polskie nagrania", "pomaton", "polton", "tonpress", "gad records", "kayax", "s p records", "jazzboy",
  "art2", "bi ma", "wifon", "metal mind", "sony music poland", "muza", "astigmatic records", "polish jazz"];
export const plLabel = (label: string) => { const n = norm(label); return PL_LABELS.some(l => n.includes(l)); };

const COMPILATION = /greatest hits|best of|the very best|various artists|anthology|the essential|zlote przeboje|\bhits\b/;
const CLASSICAL = /klasyczn|classical|symfoni|symphon|concerto|sonat\b|sonata|opera\b/;
export const isCompilation = (r: Pick<Rec, "artist" | "album">) => COMPILATION.test(norm(r.album)) || COMPILATION.test(norm(r.artist));

export function stats(recs: Rec[]) {
  const core = recs.filter(isCore);
  const owned = recs.filter(r => r.status === "OWNED");
  const want = recs.filter(r => r.status === "WANT");
  const zone = (z: Zone) => ({ owned: owned.filter(r => r.zone === z).length, total: core.filter(r => r.zone === z).length, target: TARGET[z] });
  const tlo = core.filter(r => r.role === "tlo").length;
  const sk = core.filter(r => r.role === "skupienie").length;
  const paid = recs.filter(r => isPhysical(r) && r.price != null && r.price > 0);
  const gbp = paid.filter(r => r.currency !== "PLN");
  const pln = paid.filter(r => r.currency === "PLN");
  const sum = (a: Rec[]) => a.reduce((s, r) => s + (r.price ?? 0), 0);
  return {
    owned: owned.length, want: want.length, core: core.length,
    G: zone("G"), PL: zone("PL"),
    plusA: recs.filter(r => r.status === "PLUS_A").length,
    plusB: recs.filter(r => r.status === "PLUS_B").length,
    physical: recs.filter(isPhysical).length,
    rejected: recs.filter(r => r.status === "REJECTED").length,
    role: { tlo, sk, unset: core.length - tlo - sk, pct: tlo + sk ? Math.round((100 * tlo) / (tlo + sk)) : null },
    money: { gbp: sum(gbp), gbpN: gbp.length, avg: gbp.length ? sum(gbp) / gbp.length : null, pln: sum(pln), plnN: pln.length,
      over: gbp.filter(r => (r.price ?? 0) > PRICE_MAX) },
    todo: want.filter(r => r.test === "TODO").length,
  };
}

export type Warn = { level: "bad" | "warn"; text: string };

/** Walidator reguł. `prev` = status przed zmianą (undefined dla nowej płyty). Nic nie blokuje – tylko ostrzega. */
export function validate(d: Rec, recs: Rec[], prev?: Status): Warn[] {
  const w: Warn[] = [];
  const g = greyLabel(d.label);
  if (g) w.push({ level: "bad", text: `Szara strefa: wytwórnia „${g}”. Tłoczy z kopii z domeny publicznej – nie kupuj.` });
  if (isCompilation(d)) w.push({ level: "bad", text: "Kompilacja / „Best of” – poza regułami (tylko albumy studyjne lub wybitne koncerty)." });
  if (CLASSICAL.test(norm(d.style))) w.push({ level: "warn", text: "Muzyka klasyczna – reguła: na CD, nie na winyl." });
  const core = isCore(d);
  if (core && d.nota != null && d.nota < THRESHOLD) w.push({ level: "warn", text: `Nota ${d.nota} poniżej progu ${THRESHOLD} – miejsce w sekcji ++.` });
  if (d.currency !== "PLN" && d.price != null && d.price > PRICE_MAX)
    w.push({ level: "warn", text: `£${d.price.toFixed(2)} – ponad limit Standard £${PRICE_MAX}. Tylko pula Premium.` });
  if (d.source === "Amazon UK" && plLabel(d.label))
    w.push({ level: "warn", text: "Polska wytwórnia kupowana na Amazon UK – reguła: Polska albo Discogs." });
  const others = recs.filter(r => r.id !== d.id);
  if (core && !(prev && isCore({ status: prev }))) {
    const dup = others.find(r => isCore(r) && norm(d.artist) && norm(r.artist) === norm(d.artist));
    if (dup) w.push({ level: "warn", text: `Dubel wykonawcy: w rdzeniu jest już „${dup.album}”.` });
    const s = stats(others);
    if (s.core + 1 > LIMIT) w.push({ level: "warn", text: `Rdzeń przekroczy ${LIMIT} (będzie ${s.core + 1}). Przenieś jedną płytę do ++.` });
    const z = s[d.zone];
    if (z.total + 1 > z.target) w.push({ level: "warn", text: `Strefa ${d.zone === "G" ? "globalna" : "polska"} przekroczy cel ${z.target}.` });
  }
  if (d.status !== "REJECTED") {
    const rej = others.find(r => r.status === "REJECTED" && norm(r.artist) === norm(d.artist) && norm(r.album) === norm(d.album));
    if (rej) w.push({ level: "warn", text: `Ta płyta była odrzucona: ${rej.reason}` });
  }
  if (d.status === "OWNED" && prev === "WANT" && d.test === "TODO")
    w.push({ level: "warn", text: "No Blind Buys: płyta nie przeszła testu 2 utworów." });
  return w;
}

/** Dopasowanie wyniku skanu do płyty z listy. */
export function matchRelease(artist: string, title: string, recs: Rec[]): Rec | undefined {
  const a = norm(artist), t = norm(title);
  if (!t) return undefined;
  const sameArtist = (r: Rec) => { const ra = norm(r.artist); return !!a && !!ra && (ra === a || ra.includes(a) || a.includes(ra)); };
  const sameTitle = (r: Rec) => { const rt = norm(r.album); return rt === t || (rt.length > 3 && t.length > 3 && (rt.startsWith(t) || t.startsWith(rt))); };
  const hits = recs.filter(r => sameArtist(r) && sameTitle(r));
  return hits.find(r => r.status !== "REJECTED") ?? hits[0];
}

export const blankRec = (id: number, p: Partial<Rec> = {}): Rec => ({
  id, nota: null, artist: "", album: "", style: "", zone: "G", status: "WANT", label: "", reason: "", price: null, currency: "GBP",
  code: "", notes: "", test: "TODO", role: null, year: "", catno: "", media: "", sleeve: "", source: "", ...p,
});

const COLS: (keyof Rec)[] = ["id", "status", "zone", "nota", "artist", "album", "style", "label", "year", "catno", "price", "currency",
  "source", "code", "media", "sleeve", "role", "test", "reason", "notes"];
export function toCSV(recs: Rec[]) {
  const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [COLS.join(","), ...recs.map(r => COLS.map(c => esc(r[c])).join(","))].join("\n");
}

export function parseBackup(text: string): { recs: Rec[]; photos: Record<number, string> } {
  const d = JSON.parse(text);
  const recs: unknown = Array.isArray(d) ? d : d?.recs;
  if (!Array.isArray(recs) || !recs.every(r => r && typeof r.id === "number" && typeof r.album === "string" && typeof r.status === "string"))
    throw new Error("To nie jest kopia zapasowa Projektu 108++.");
  return { recs: recs.map(r => ({ ...blankRec(r.id), ...r })) as Rec[], photos: (d && !Array.isArray(d) && d.photos) || {} };
}
