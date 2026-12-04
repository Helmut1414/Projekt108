import React, { useEffect, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { Rec, Status } from "./types";
import { GOLDMINE, SOURCES, STATUS_LABEL } from "./types";
import { validate } from "./logic";
import { pickPhoto } from "./photos";
import { Cover, Field, Nota, Seg, StatusPill, s as u } from "./ui";
import { C, serif } from "./theme";

export type Open = { rec: Rec; isNew?: boolean; buy?: boolean };

export default function RecordSheet({ open, recs, photo, cover, onCommit, onPhoto, onClose }: {
  open: Open | null; recs: Rec[]; photo?: string; cover?: string;
  onCommit: (r: Rec) => void; onPhoto: (id: number, uri: string | null) => void; onClose: () => void;
}) {
  const ins = useSafeAreaInsets();
  const [d, setD] = useState<Rec | null>(null);
  const [notaS, setNotaS] = useState("");
  const [priceS, setPriceS] = useState("");
  const [buy, setBuy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const r = open.buy ? { ...open.rec, status: "OWNED" as Status, currency: open.rec.currency ?? "GBP" } : open.rec;
    setD(r); setNotaS(r.nota == null ? "" : String(r.nota)); setPriceS(r.price == null ? "" : String(r.price)); setBuy(!!open.buy);
  }, [open]);

  const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return isNaN(n) ? null : n; };
  const draft: Rec | null = useMemo(() => d && ({
    ...d, nota: notaS.trim() === "" ? null : Math.max(0, Math.min(100, Math.round(num(notaS) ?? 0))), price: priceS.trim() === "" ? null : num(priceS),
  }), [d, notaS, priceS]);
  const warns = useMemo(() => (draft && open ? validate(draft, recs, open.isNew ? undefined : open.rec.status) : []), [draft, recs, open]);
  if (!open || !d || !draft) return null;

  const set = (p: Partial<Rec>) => setD({ ...d, ...p });
  const orig = open.rec;
  const moved = draft.status !== orig.status && !open.isNew;
  const missing = !draft.artist.trim() || !draft.album.trim();

  const save = () => {
    if (missing) return Alert.alert("Brak danych", "Podaj wykonawcę i tytuł albumu.");
    const done = () => { onCommit(draft); onClose(); };
    const bad = warns.filter(w => w.level === "bad");
    if (bad.length) Alert.alert("Ta płyta łamie Twoje reguły", bad.map(w => "• " + w.text).join("\n"),
      [{ text: "Wróć", style: "cancel" }, { text: "Zapisz mimo to", style: "destructive", onPress: done }]);
    else done();
  };
  const changeStatus = (st: Status, startBuy = false) => { set({ status: st, ...(startBuy ? { currency: d.currency ?? "GBP" } : {}) }); setBuy(startBuy); };
  const photoMenu = () => Alert.alert("Zdjęcie mojego egzemplarza", undefined, [
    { text: "Zrób zdjęcie", onPress: () => pickPhoto(true).then(p => p && onPhoto(d.id, p)).catch(() => {}) },
    { text: "Z galerii", onPress: () => pickPhoto(false).then(p => p && onPhoto(d.id, p)).catch(() => {}) },
    ...(photo ? [{ text: "Usuń zdjęcie", style: "destructive" as const, onPress: () => onPhoto(d.id, null) }] : []),
    { text: "Anuluj", style: "cancel" as const },
  ]);

  const title = open.isNew ? "Nowa płyta" : buy ? "Kupiono" : STATUS_LABEL[orig.status];
  const purchase = draft.status === "OWNED" || draft.status === "PLUS_A" || draft.status === "PLUS_B";

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[s.top, { paddingTop: ins.top + 8 }]}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Zamknij"><Ionicons name="close" size={26} color={C.ink} /></Pressable>
          <Text style={s.topT}>{title}</Text>
          <Pressable onPress={save} hitSlop={12} accessibilityLabel="Zapisz"><Text style={s.saveT}>Zapisz</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: ins.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <View style={s.head}>
            <Pressable onPress={photoMenu} accessibilityLabel="Zdjęcie mojego egzemplarza">
              <Cover rec={draft} photo={photo} url={cover} size={132} />
              <View style={s.cam}><Ionicons name="camera" size={16} color={C.accentInk} /></View>
            </Pressable>
            <View style={{ flex: 1 }}>
              {!open.isNew && <>
                <Text style={s.artist}>{draft.artist}</Text>
                <Text style={s.album}>{draft.album}</Text>
              </>}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 }}>
                <Nota v={draft.nota} big /><StatusPill status={draft.status} />
              </View>
              {moved && <Text style={[u.small, { color: C.accent, marginTop: 6 }]}>Zmiana: {STATUS_LABEL[orig.status]} → {STATUS_LABEL[draft.status]}</Text>}
            </View>
          </View>

          {warns.length > 0 && (
            <View style={[u.card, { borderColor: warns.some(w => w.level === "bad") ? C.bad : C.warn, marginTop: 14 }]}>
              {warns.map(w => (
                <View key={w.text} style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
                  <Ionicons name={w.level === "bad" ? "close-circle" : "warning"} size={17} color={w.level === "bad" ? C.bad : C.warn} />
                  <Text style={[u.small, { color: C.ink, flex: 1 }]}>{w.text}</Text>
                </View>
              ))}
            </View>
          )}

          {!open.isNew && !buy && (
            <View style={s.actions}>
              {orig.status === "WANT" && draft.status === "WANT" && <>
                <Act icon="bag-check-outline" text="Kupiono" primary onPress={() => changeStatus("OWNED", true)} />
                <Act icon="remove-circle-outline" text="Odrzuć" onPress={() => changeStatus("REJECTED")} />
              </>}
              {orig.status === "OWNED" && draft.status === "OWNED" && <Act icon="arrow-down-circle-outline" text="Przenieś do ++" onPress={() => changeStatus("PLUS_A")} />}
              {(orig.status === "PLUS_A" || orig.status === "PLUS_B") && draft.status === orig.status &&
                <Act icon="arrow-up-circle-outline" text="Przywróć do rdzenia" onPress={() => changeStatus("OWNED")} />}
              {orig.status === "REJECTED" && draft.status === "REJECTED" && <Act icon="refresh" text="Przywróć na listę zakupów" onPress={() => changeStatus("WANT")} />}
              {moved && <Act icon="arrow-undo-outline" text="Cofnij" onPress={() => { set({ status: orig.status }); setBuy(false); }} />}
            </View>
          )}

          {open.isNew && <>
            <Field label="WYKONAWCA" value={d.artist} onChange={v => set({ artist: v })} />
            <Field label="ALBUM" value={d.album} onChange={v => set({ album: v })} />
            <Text style={u.fieldL}>GDZIE</Text>
            <Seg options={[{ k: "WANT" as Status, label: "Do kupienia" }, { k: "OWNED" as Status, label: "Mam – rdzeń" }, { k: "PLUS_A" as Status, label: "Mam – ++" }]}
              value={d.status} onChange={v => set({ status: v, test: v === "WANT" ? "TODO" : "" })} />
            <View style={{ height: 12 }} />
          </>}

          {(buy || purchase) && <Section title={buy ? "ZAKUP" : "MÓJ EGZEMPLARZ"} />}
          {(buy || purchase) && <>
            <View style={s.two}>
              <Field half label="CENA" value={priceS} onChange={setPriceS} numeric placeholder="np. 24.99" />
              <View style={{ flex: 1 }}>
                <Text style={u.fieldL}>WALUTA</Text>
                <Seg options={[{ k: "GBP", label: "£" }, { k: "PLN", label: "zł" }]} value={d.currency ?? "GBP"} onChange={v => set({ currency: v })} />
              </View>
            </View>
            <Text style={u.fieldL}>ŹRÓDŁO</Text>
            <Seg options={SOURCES.map(x => ({ k: x, label: x === "Amazon UK" ? "Amazon" : x }))} value={d.source} onChange={v => set({ source: v })} />
            <View style={{ height: 12 }} />
          </>}

          <Field label={draft.status === "WANT" ? "WYMAGANY LABEL / WYDANIE" : "WYDANIE / LABEL"} value={d.label} onChange={v => set({ label: v })} placeholder="np. Blue Note Classic Vinyl, 180g" />
          <View style={s.two}>
            <Field half label="ROK" value={d.year} onChange={v => set({ year: v })} numeric />
            <Field half label="NR KATALOGOWY" value={d.catno} onChange={v => set({ catno: v })} />
          </View>
          <Field label="ASIN / DISCOGS / KOD" value={d.code} onChange={v => set({ code: v })} />

          {(buy || purchase) && <>
            <Text style={u.fieldL}>STAN PŁYTY (GOLDMINE)</Text>
            <Grade value={d.media} onChange={v => set({ media: v })} />
            <Text style={[u.fieldL, { marginTop: 12 }]}>STAN OKŁADKI</Text>
            <Grade value={d.sleeve} onChange={v => set({ sleeve: v })} />
            <View style={{ height: 12 }} />
          </>}

          <Section title="OCENA I PROFIL" />
          <View style={s.two}>
            <Field half label="NOTA (0–100)" value={notaS} onChange={setNotaS} numeric placeholder="po teście" />
            <View style={{ flex: 1 }}>
              <Text style={u.fieldL}>STREFA</Text>
              <Seg options={[{ k: "G", label: "Global" }, { k: "PL", label: "PL" }]} value={d.zone} onChange={v => set({ zone: v })} />
            </View>
          </View>
          <Field label="STYL" value={d.style} onChange={v => set({ style: v })} />
          <Text style={u.fieldL}>FUNKCJA</Text>
          <Seg options={[{ k: "tlo", label: "Tło" }, { k: "skupienie", label: "Skupienie" }, { k: null, label: "Nie wiem" }]} value={d.role} onChange={v => set({ role: v })} />
          {draft.status === "WANT" && <>
            <Text style={[u.fieldL, { marginTop: 12 }]}>NO BLIND BUYS</Text>
            <Seg options={[{ k: "TODO", label: "Do odsłuchu" }, { k: "OK", label: "Zatwierdzona" }]} value={d.test || "TODO"} onChange={v => set({ test: v })} />
          </>}
          <View style={{ height: 12 }} />
          {(draft.status === "PLUS_A" || draft.status === "PLUS_B" || draft.status === "REJECTED") &&
            <Field label="POWÓD" value={d.reason} onChange={v => set({ reason: v })} multiline />}
          <Field label={buy ? "NOTATKI Z ODSŁUCHU (TRZASKI, TŁOCZENIE)" : "NOTATKI"} value={d.notes} onChange={v => set({ notes: v })} multiline />

          <Pressable style={[u.btn, { marginTop: 8 }]} onPress={save}>
            <Text style={u.btnT}>{buy ? "Zapisz zakup" : open.isNew ? "Dodaj płytę" : "Zapisz"}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Act({ icon, text, onPress, primary }: { icon: any; text: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable style={[s.act, primary && { backgroundColor: C.accent, borderColor: C.accent }]} onPress={onPress}>
      <Ionicons name={icon} size={18} color={primary ? C.accentInk : C.ink} />
      <Text style={[s.actT, primary && { color: C.accentInk }]}>{text}</Text>
    </Pressable>
  );
}
function Section({ title }: { title: string }) { return <Text style={s.section}>{title}</Text>; }
function Grade({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {GOLDMINE.map(g => (
        <Pressable key={g} onPress={() => onChange(value === g ? "" : g)} style={[s.grade, value === g && { backgroundColor: C.accent, borderColor: C.accent }]}>
          <Text style={{ color: value === g ? C.accentInk : C.ink, fontWeight: "700" }}>{g}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  topT: { color: C.ink, fontSize: 16, fontWeight: "700" },
  saveT: { color: C.accent, fontSize: 16, fontWeight: "700" },
  head: { flexDirection: "row", gap: 16 },
  cam: { position: "absolute", right: 6, bottom: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: C.accent, alignItems: "center", justifyContent: "center" },
  artist: { color: C.dim, fontSize: 15 },
  album: { color: C.ink, fontFamily: serif, fontSize: 22, lineHeight: 27, fontWeight: "700", marginTop: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14, marginBottom: 4 },
  act: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, height: 42 },
  actT: { color: C.ink, fontWeight: "600", fontSize: 14 },
  section: { color: C.accent, fontSize: 12, fontWeight: "700", letterSpacing: 1, marginTop: 18, marginBottom: 10 },
  two: { flexDirection: "row", gap: 12 },
  grade: { minWidth: 44, height: 38, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
});
