import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Rec } from "./types";
import { exportCsv, exportJson, importJson } from "./backup";
import { SEED } from "./seed";
import { s as u } from "./ui";
import { C } from "./theme";

const GEAR: [string, string, string][] = [
  ["disc-outline", "Gramofon", "Thorens TD166 · wkładka AT95E (szlif eliptyczny, wrażliwa na zniekształcenia przy końcu strony)"],
  ["hardware-chip-outline", "Wzmacniacz", "Yamaha A-S500 – analityczny, szybki, neutralny"],
  ["volume-high-outline", "Kolumny", "Wharfedale Diamond 121 – ciepła średnica, spadek poniżej ~50 Hz"],
  ["radio-outline", "CD", "Cambridge Audio Azur – muzyka klasyczna"],
];
const RULES: string[] = [
  "Rdzeń: 108 płyt – 74 globalne / 34 polskie. Aplikacja ostrzega, nie blokuje.",
  "Próg wejścia do rdzenia: nota 78/100. Niżej albo niezgodne z profilem → sekcja ++.",
  "Profil: 60–70% płyt do tła. Każdą płytę oznaczasz sam: tło albo skupienie.",
  "Bez gęstych, przesterowanych ścian dźwięku i płyt opartych na sub-basie.",
  "Budżet Standard: do £32 za płytę (cel £18–28). Premium tylko dla wydań referencyjnych.",
  "Długie albumy (od ~45 min) – wybieraj 2LP: krótsze strony, mniej zniekształceń przy końcu strony.",
  "Geografia zakupów wg wytwórni: polskie wytwórnie – w Polsce lub na Discogs; zagraniczne (Ninja Tune, ECM, ACT) – Amazon UK „sold by Amazon” lub Discogs UK.",
  "Bez kompilacji „Best of” / „Various Artists”. Koncerty pokroju MTV Unplugged – tak.",
  "Szara strefa: DOL, WaxTime, Doxy, Pan Am, Not Now Music, Jazz Wax – nie kupować.",
  "Klasyka na CD, nie na winyl.",
  "No Blind Buys: test 2 utworów w sieci przed zakupem nieznanej płyty.",
  "Bez dubli wykonawców przy nowych zakupach. Posiadane duble zostają.",
];

export default function Profile({ recs, photos, onReplace, bottom }: {
  recs: Rec[]; photos: Record<number, string>; onReplace: (r: Rec[], p?: Record<number, string>) => void; bottom: number;
}) {
  const fail = (e: unknown) => Alert.alert("Nie udało się", e instanceof Error ? e.message : "Spróbuj ponownie.");
  const doImport = async () => {
    try {
      const b = await importJson();
      if (!b) return;
      Alert.alert("Wczytać kopię?", `Kopia zawiera ${b.recs.length} płyt. Obecna kolekcja w telefonie zostanie zastąpiona.`, [
        { text: "Anuluj", style: "cancel" }, { text: "Wczytaj", style: "destructive", onPress: () => onReplace(b.recs, b.photos) }]);
    } catch (e) { fail(e); }
  };
  const reset = () => Alert.alert("Przywrócić stan początkowy?", "Wszystkie zmiany (zakupy, ceny, notatki) zostaną utracone. Zdjęcia zostają. Najpierw zrób kopię.", [
    { text: "Anuluj", style: "cancel" }, { text: "Przywróć", style: "destructive", onPress: () => onReplace(SEED) }]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 20 }}>
      <View style={u.card}>
        <Text style={[u.h2, { marginBottom: 10 }]}>Tor audio</Text>
        {GEAR.map(([icon, k, v]) => (
          <View key={k} style={s.gear}>
            <Ionicons name={icon as any} size={20} color={C.accent} />
            <View style={{ flex: 1 }}><Text style={s.k}>{k}</Text><Text style={u.small}>{v}</Text></View>
          </View>
        ))}
      </View>
      <View style={u.card}>
        <Text style={[u.h2, { marginBottom: 10 }]}>Reguły</Text>
        {RULES.map((r, i) => (
          <View key={i} style={s.rule}><Text style={s.n}>{i + 1}</Text><Text style={[u.small, { color: C.ink, flex: 1 }]}>{r}</Text></View>
        ))}
      </View>
      <View style={u.card}>
        <Text style={[u.h2, { marginBottom: 6 }]}>Kopia zapasowa</Text>
        <Text style={[u.small, { marginBottom: 12 }]}>Kolekcja jest zapisana tylko w tym telefonie. Rób kopię po większych zmianach i trzymaj ją np. na Dysku Google.</Text>
        <Pressable style={u.btn} onPress={() => exportJson(recs, photos).catch(fail)}>
          <Ionicons name="cloud-upload-outline" size={20} color={C.accentInk} /><Text style={u.btnT}>Zapisz kopię (JSON)</Text></Pressable>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
          <Pressable style={[u.btn, u.ghost, { flex: 1 }]} onPress={() => exportCsv(recs).catch(fail)}><Text style={[u.btnT, { color: C.ink }]}>Arkusz CSV</Text></Pressable>
          <Pressable style={[u.btn, u.ghost, { flex: 1 }]} onPress={doImport}><Text style={[u.btnT, { color: C.ink }]}>Wczytaj kopię</Text></Pressable>
        </View>
        <Pressable onPress={reset} style={{ marginTop: 16, alignSelf: "center" }}><Text style={{ color: C.bad }}>Przywróć stan początkowy</Text></Pressable>
      </View>
      <Text style={[u.small, { textAlign: "center" }]}>Okładki: MusicBrainz / Cover Art Archive</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  gear: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 10 },
  k: { color: C.ink, fontWeight: "700", fontSize: 14 },
  rule: { flexDirection: "row", gap: 10, marginBottom: 8 },
  n: { color: C.accent, fontWeight: "700", width: 18, textAlign: "right" },
});
