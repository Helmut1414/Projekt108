import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SEED } from "./seed";
import type { Rec } from "./types";

const KEY = "p108_collection_v1";
const PHOTOS = "p108_photos_v1";

/** Cała kolekcja w pamięci telefonu. Każda zmiana zapisuje się od razu. */
export function useCollection() {
  const [recs, setRecs] = useState<Rec[]>([]);
  const [photos, setPhotos] = useState<Record<number, string>>({});
  const [ready, setReady] = useState(false);
  const ref = useRef<Rec[]>([]);

  useEffect(() => {
    (async () => {
      let data: Rec[] = SEED;
      try { const raw = await AsyncStorage.getItem(KEY); if (raw) data = JSON.parse(raw); } catch { /* fall back to seed */ }
      try { const p = await AsyncStorage.getItem(PHOTOS); if (p) setPhotos(JSON.parse(p)); } catch { /* none */ }
      ref.current = data; setRecs(data); setReady(true);
    })();
  }, []);

  const persist = (next: Rec[]) => { ref.current = next; setRecs(next); AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {}); };

  const upsert = useCallback((r: Rec) => {
    const cur = ref.current;
    persist(cur.some(x => x.id === r.id) ? cur.map(x => (x.id === r.id ? r : x)) : [...cur, r]);
  }, []);
  const replaceAll = useCallback((next: Rec[], nextPhotos?: Record<number, string>) => {
    persist(next);
    if (nextPhotos) { setPhotos(nextPhotos); AsyncStorage.setItem(PHOTOS, JSON.stringify(nextPhotos)).catch(() => {}); }
  }, []);
  const setPhoto = useCallback((id: number, uri: string | null) => {
    setPhotos(prev => {
      const next = { ...prev };
      if (uri) next[id] = uri; else delete next[id];
      AsyncStorage.setItem(PHOTOS, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  const nextId = () => Math.max(0, ...ref.current.map(r => r.id)) + 1;

  return { recs, photos, ready, upsert, replaceAll, setPhoto, nextId };
}
