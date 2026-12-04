import React, { useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { Rec } from "./types";
import { blankRec, greyLabel, isCompilation, matchRelease } from "./logic";
import { lookupBarcode, Scan } from "./covers";
import { s as u } from "./ui";
import { C, serif } from "./theme";

type Res = { code: string; scan: Scan | null; rec?: Rec; offline?: boolean };

export default function Scanner({ recs, onOpen, onAdd, active, bottom }: {
  recs: Rec[]; bottom: number; onOpen: (r: Rec, buy: boolean, extra?: Partial<Rec>) => void; onAdd: (p: Partial<Rec>) => void; active: boolean;
}) {
  const ins = useSafeAreaInsets();
  const [perm, ask] = useCameraPermissions();
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);
  const lock = useRef(false);

  async function handle(code: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    let r: Res;
    try {
      const scan = await lookupBarcode(code);
      r = { code, scan, rec: scan ? matchRelease(scan.artist, scan.title, recs) : undefined };
    } catch { r = { code, scan: null, offline: true }; }
    setBusy(false); setRes(r);
    const good = r.rec?.status === "WANT" && !r.scan?.labels.some(l => greyLabel(l));
    Haptics.notificationAsync(good ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }
  const again = () => { setRes(null); lock.current = false; };

  if (!perm) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!perm.granted) return (
    <View style={[s.center, { flex: 1 }]}>
      <Ionicons name="barcode-outline" size={56} color={C.accent} />
      <Text style={s.permT}>Skaner czyta kod kreskowy z tyłu okładki i sprawdza płytę z Twoją listą i regułami.</Text>
      <Pressable style={u.btn} onPress={perm.canAskAgain ? ask : () => Linking.openSettings()}>
        <Text style={u.btnT}>{perm.canAskAgain ? "Zezwól na aparat" : "Otwórz ustawienia"}</Text>
      </Pressable>
    </View>
  );

  const grey = res?.scan?.labels.map(greyLabel).find(Boolean);
  const comp = res?.scan && isCompilation({ artist: res.scan.artist, album: res.scan.title });
  const r = res?.rec ? recs.find(x => x.id === res.rec!.id) : undefined;   // aktualny stan, np. po „Kupiono”
  const verdict = !res ? null
    : res.offline ? { c: C.warn, t: "Brak połączenia", d: "Płytę można rozpoznać tylko online. Sprawdź tytuł w katalogu." }
    : !res.scan ? { c: C.dim, t: "Nieznany kod", d: `Kodu ${res.code} nie ma w bazie MusicBrainz.` }
    : grey ? { c: C.bad, t: "Szara strefa – nie kupuj", d: `Wytwórnia ${grey} tłoczy z kopii z domeny publicznej.` }
    : r?.status === "WANT" ? { c: C.ok, t: "Szukasz tej płyty!", d: r.label ? `Wymagane wydanie: ${r.label}` : "Na Twojej liście zakupów." }
    : r?.status === "OWNED" ? { c: C.accent, t: "Już masz – w rdzeniu", d: r.label || "" }
    : r?.status === "PLUS_A" || r?.status === "PLUS_B" ? { c: C.dim, t: "Masz – w sekcji ++", d: r.reason }
    : r?.status === "REJECTED" ? { c: C.bad, t: "Odrzucona z planu", d: r.reason }
    : comp ? { c: C.bad, t: "Kompilacja", d: "Poza regułami: tylko albumy studyjne lub wybitne koncerty." }
    : { c: C.dim, t: "Nie ma na Twojej liście", d: "Możesz ją dodać – walidator sprawdzi reguły." };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {active && <CameraView style={StyleSheet.absoluteFill} enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: ["ean13", "upc_a"] }}
        onBarcodeScanned={res || busy ? undefined : ({ data }) => handle(data)} />}
      <Pressable style={[s.torch, { top: ins.top + 10 }, torch && { backgroundColor: C.accent }]} onPress={() => setTorch(t => !t)} accessibilityLabel="Latarka">
        <Ionicons name={torch ? "flashlight" : "flashlight-outline"} size={22} color={torch ? C.accentInk : "#fff"} />
      </Pressable>
      {!res && (
        <View style={s.aim} pointerEvents="none">
          <View style={s.frame} />
          <Text style={s.hint}>{busy ? "Sprawdzam…" : "Kod kreskowy z tyłu okładki w ramce"}</Text>
          {busy && <ActivityIndicator color={C.accent} style={{ marginTop: 10 }} />}
        </View>
      )}
      {res && verdict && (
        <View style={[s.sheet, { bottom }]}>
          <Text style={[s.verdict, { color: verdict.c }]}>{verdict.t}</Text>
          {res.scan && <Text style={s.title}>{res.scan.artist} – {res.scan.title}</Text>}
          {res.scan && <Text style={u.small}>{[res.scan.labels.join(", "), res.scan.year, res.scan.country].filter(Boolean).join(" · ")}</Text>}
          {!!verdict.d && <Text style={[u.small, { color: C.ink, marginTop: 6 }]}>{verdict.d}</Text>}
          <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
            {r?.status === "WANT" && !grey && <Pressable style={[u.btn, { flex: 1 }]} onPress={() => onOpen(r, true, { code: res.code, label: res.scan?.labels.join(" / ") || r.label, year: res.scan?.year || r.year })}>
              <Text style={u.btnT}>Kupiono</Text></Pressable>}
            {r && r.status !== "WANT" && <Pressable style={[u.btn, u.ghost, { flex: 1 }]} onPress={() => onOpen(r, false)}><Text style={[u.btnT, { color: C.ink }]}>Karta płyty</Text></Pressable>}
            {!r && res.scan && <Pressable style={[u.btn, u.ghost, { flex: 1 }]} onPress={() => onAdd({ artist: res.scan!.artist, album: res.scan!.title, label: res.scan!.labels.join(" / "), year: res.scan!.year, code: res.code })}>
              <Text style={[u.btnT, { color: C.ink }]}>Dodaj do listy</Text></Pressable>}
            <Pressable style={[u.btn, u.ghost, { flex: 1 }]} onPress={again}><Text style={[u.btnT, { color: C.ink }]}>Skanuj dalej</Text></Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: C.bg, gap: 18 },
  permT: { color: C.ink, fontSize: 16, lineHeight: 23, textAlign: "center" },
  torch: { position: "absolute", right: 16, width: 46, height: 46, borderRadius: 23, backgroundColor: "#000a", alignItems: "center", justifyContent: "center", zIndex: 2 },
  aim: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  frame: { width: "78%", height: 140, borderColor: C.accent, borderWidth: 3, borderRadius: 18 },
  hint: { color: "#fff", fontSize: 15, backgroundColor: "#000a", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, marginTop: 18, overflow: "hidden" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: C.surface, padding: 20, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: C.line },
  verdict: { fontSize: 15, fontWeight: "800", letterSpacing: 0.3, marginBottom: 6 },
  title: { color: C.ink, fontFamily: serif, fontSize: 21, fontWeight: "700", marginBottom: 4 },
});
