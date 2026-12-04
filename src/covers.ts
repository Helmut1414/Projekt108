import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Rec } from "./types";

// Okładki: MusicBrainz (wyszukanie albumu) + Cover Art Archive (obraz). MusicBrainz wymaga
// przedstawienia się aplikacji i pozwala na ok. 1 zapytanie na sekundę.
const UA = "Projekt108/1.0 (Android, private collection app)";
const KEY = "p108_covers_v1";

async function getJson(url: string): Promise<any> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: ctl.signal });
    if (r.status === 503) throw new Error("rate");
    return r.ok ? await r.json() : null;
  } finally { clearTimeout(t); }
}
const q = (s: string) => s.replace(/(["\\])/g, "\\$1");

export async function findCover(r: Pick<Rec, "artist" | "album">): Promise<string> {
  const album = r.album.replace(/\s*\((19|20)\d\d\)$/, "").replace(/ OST$/, "");
  const query = r.artist && r.artist !== "Various Artists"
    ? `releasegroup:"${q(album)}" AND artist:"${q(r.artist)}"` : `releasegroup:"${q(album)}"`;
  const d = await getJson(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(query)}&fmt=json&limit=5`);
  const g = (d?.["release-groups"] ?? []).find((x: any) => (x.score ?? 0) >= 85);
  return g ? `https://coverartarchive.org/release-group/${g.id}/front-250` : "";
}

export type Scan = { title: string; artist: string; labels: string[]; year: string; country: string };
export async function lookupBarcode(code: string): Promise<Scan | null> {
  const d = await getJson(`https://musicbrainz.org/ws/2/release/?query=barcode:${encodeURIComponent(code)}&fmt=json&limit=3`);
  const r = d?.releases?.[0];
  if (!r) return null;
  const artist = (r["artist-credit"] ?? []).map((a: any) => (a.name ?? a.artist?.name ?? "") + (a.joinphrase ?? "")).join("").trim();
  const labels = [...new Set<string>((r["label-info"] ?? []).map((l: any) => l?.label?.name).filter(Boolean))];
  return { title: r.title ?? "", artist, labels, year: (r.date ?? "").slice(0, 4), country: r.country ?? "" };
}

/** Pobiera brakujące okładki w tle, po jednej na ~1,1 s, i zapamiętuje wynik w telefonie. */
export function useCovers(recs: Rec[], skip: Record<number, string>) {
  const [map, setMap] = useState<Record<number, string>>({});
  const loaded = useRef(false);
  const running = useRef(false);
  const mapRef = useRef<Record<number, string>>({});

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => { mapRef.current = raw ? JSON.parse(raw) : {}; setMap(mapRef.current); loaded.current = true; })
      .catch(() => { loaded.current = true; });
  }, []);

  useEffect(() => {
    let alive = true;
    const order = (r: Rec) => ({ OWNED: 0, WANT: 1, PLUS_A: 2, PLUS_B: 3, REJECTED: 4 }[r.status]);
    const run = async () => {
      if (running.current) { setTimeout(() => alive && run(), 1500); return; }
      if (!loaded.current) { setTimeout(() => alive && run(), 300); return; }
      running.current = true;
      const todo = [...recs].sort((a, b) => order(a) - order(b)).filter(r => mapRef.current[r.id] === undefined && !skip[r.id]);
      for (const r of todo) {
        if (!alive) break;
        try {
          const url = await findCover(r);
          mapRef.current = { ...mapRef.current, [r.id]: url };
          setMap(mapRef.current);
          AsyncStorage.setItem(KEY, JSON.stringify(mapRef.current)).catch(() => {});
        } catch { break; }                       // offline or rate-limited: try again next time
        await new Promise(res => setTimeout(res, 1100));
      }
      running.current = false;
    };
    run();
    return () => { alive = false; };
  }, [recs, skip]);

  const forget = (id: number) => { const n = { ...mapRef.current }; delete n[id]; mapRef.current = n; setMap(n); AsyncStorage.setItem(KEY, JSON.stringify(n)).catch(() => {}); };
  return { covers: map, forget };
}
