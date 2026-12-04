import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Rec } from "./types";
import { PRICE_MAX } from "./logic";
import { Cover, Nota, StatusPill, Tag, s as u } from "./ui";
import { C } from "./theme";

export type Tab = "OWNED" | "G" | "PL" | "PLUS" | "REJECTED";
export type Filter = { tab: Tab; todo?: boolean; unset?: boolean };
type Sort = "nota-" | "nota+" | "artist" | "price";
const SORTS: { k: Sort; label: string }[] = [{ k: "nota-", label: "Nota ↓" }, { k: "nota+", label: "Nota ↑" }, { k: "artist", label: "A–Z" }, { k: "price", label: "Cena" }];
type Row = { h: string } | { r: Rec };

export default function Catalog({ recs, photos, covers, filter, setFilter, onOpen, onAdd, bottom }: {
  recs: Rec[]; photos: Record<number, string>; covers: Record<number, string>; filter: Filter; setFilter: (f: Filter) => void;
  onOpen: (r: Rec) => void; onAdd: () => void; bottom: number;
}) {
  const [q, setQ] = useState("");
  const [zone, setZone] = useState<"all" | "G" | "PL">("all");
  const [sort, setSort] = useState<Sort>("nota-");

  const inTab = (r: Rec, t: Tab) =>
    t === "OWNED" ? r.status === "OWNED" : t === "G" ? r.status === "WANT" && r.zone === "G" : t === "PL" ? r.status === "WANT" && r.zone === "PL"
      : t === "PLUS" ? r.status === "PLUS_A" || r.status === "PLUS_B" : r.status === "REJECTED";
  const TABS: { k: Tab; label: string }[] = [
    { k: "OWNED", label: "Rdzeń" }, { k: "G", label: "Globalne" }, { k: "PL", label: "Polskie" }, { k: "PLUS", label: "++" }, { k: "REJECTED", label: "Odrzucone" }];
  const zoneable = filter.tab === "OWNED" || filter.tab === "PLUS" || filter.tab === "REJECTED";

  const rows: Row[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = recs.filter(r => inTab(r, filter.tab))
      .filter(r => !zoneable || zone === "all" || r.zone === zone)
      .filter(r => !filter.todo || r.test === "TODO")
      .filter(r => !filter.unset || r.role == null)
      .filter(r => !t || `${r.artist} ${r.album} ${r.style} ${r.label} ${r.notes}`.toLowerCase().includes(t));
    const cmp = (a: Rec, b: Rec) =>
      sort === "artist" ? a.artist.localeCompare(b.artist, "pl") || a.album.localeCompare(b.album, "pl")
        : sort === "price" ? (b.price ?? -1) - (a.price ?? -1)
          : sort === "nota+" ? (a.nota ?? 999) - (b.nota ?? 999) : (b.nota ?? -1) - (a.nota ?? -1);
    list.sort(cmp);
    if (filter.tab !== "PLUS") return list.map(r => ({ r }));
    const A = list.filter(r => r.status === "PLUS_A"), B = list.filter(r => r.status === "PLUS_B");
    return [
      ...(A.length ? [{ h: `A · Przesunięte z rdzenia (${A.length})` }, ...A.map(r => ({ r }))] : []),
      ...(B.length ? [{ h: `B · Pod kreską / weto (${B.length})` }, ...B.map(r => ({ r }))] : []),
    ];
  }, [recs, filter, q, zone, sort]);
  const count = rows.filter(x => "r" in x).length;

  const render = ({ item }: { item: Row }) => {
    if ("h" in item) return <Text style={s.h}>{item.h}</Text>;
    const r = item.r;
    const over = r.currency !== "PLN" && (r.price ?? 0) > PRICE_MAX;
    return (
      <Pressable style={s.row} onPress={() => onOpen(r)} accessibilityRole="button" accessibilityLabel={`${r.artist}, ${r.album}`}>
        <Cover rec={r} photo={photos[r.id]} url={covers[r.id]} size={58} />
        <View style={{ flex: 1 }}>
          <Text style={s.artist} numberOfLines={1}>{r.artist}</Text>
          <Text style={s.album} numberOfLines={1}>{r.album}</Text>
          <Text style={s.meta} numberOfLines={1}>{[r.style, r.label].filter(Boolean).join(" · ") || r.reason}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {filter.tab === "OWNED" || filter.tab === "PLUS" ? <Tag text={r.zone === "PL" ? "PL" : "GLOBAL"} color={r.zone === "PL" ? C.pl : C.g} /> : null}
            {r.test === "TODO" && r.status === "WANT" && <Tag text="DO ODSŁUCHU" color={C.warn} />}
            {r.role && <Tag text={r.role === "tlo" ? "TŁO" : "SKUPIENIE"} color={r.role === "tlo" ? C.ok : C.accent} />}
            {r.price != null && <Tag text={(r.currency === "PLN" ? `${r.price.toFixed(2)} zł` : `£${r.price.toFixed(2)}`)} color={over ? C.bad : C.dim} />}
          </View>
        </View>
        <Nota v={r.nota} />
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={s.tabs}>
        {TABS.map(t => {
          const n = recs.filter(r => inTab(r, t.k)).length;
          const on = filter.tab === t.k;
          return (
            <Pressable key={t.k} onPress={() => setFilter({ tab: t.k })} style={[s.tab, on && s.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[s.tabT, on && s.tabTOn]}>{t.label} <Text style={{ opacity: 0.7 }}>{n}</Text></Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={s.search}>
        <Ionicons name="search" size={18} color={C.dim} />
        <TextInput style={s.searchIn} value={q} onChangeText={setQ} placeholder="Wykonawca, album, styl, label" placeholderTextColor={C.dim} autoCorrect={false} />
        {!!q && <Pressable onPress={() => setQ("")} hitSlop={10}><Ionicons name="close-circle" size={18} color={C.dim} /></Pressable>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={s.chips}>
        {SORTS.map(o => <Chip key={o.k} on={sort === o.k} text={o.label} onPress={() => setSort(o.k)} />)}
        <View style={s.sep} />
        {zoneable && (["all", "G", "PL"] as const).map(z => <Chip key={z} on={zone === z} text={z === "all" ? "Obie strefy" : z === "G" ? "Global" : "PL"} onPress={() => setZone(z)} />)}
        {(filter.tab === "G" || filter.tab === "PL") && <Chip on={!!filter.todo} text="Do odsłuchu" onPress={() => setFilter({ ...filter, todo: !filter.todo })} />}
        {(filter.tab === "OWNED" || filter.tab === "G" || filter.tab === "PL") && <Chip on={!!filter.unset} text="Bez tło/skupienie" onPress={() => setFilter({ ...filter, unset: !filter.unset })} />}
      </ScrollView>
      <FlatList data={rows} keyExtractor={(x, i) => ("r" in x ? String(x.r.id) : "h" + i)} renderItem={render}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottom + 80 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        ListHeaderComponent={<Text style={s.count}>{count} {count === 1 ? "płyta" : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? "płyty" : "płyt"}</Text>}
        ListEmptyComponent={<Text style={[u.small, { textAlign: "center", marginTop: 30 }]}>Nic tu nie pasuje do filtrów.</Text>} />
      <Pressable style={[u.btn, s.fab, { bottom: bottom + 14 }]} onPress={onAdd} accessibilityLabel="Dodaj płytę">
        <Ionicons name="add" size={22} color={C.accentInk} /><Text style={u.btnT}>Dodaj płytę</Text>
      </Pressable>
    </View>
  );
}

function Chip({ on, text, onPress }: { on: boolean; text: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}><Text style={[s.chipT, on && { color: C.accentInk, fontWeight: "700" }]}>{text}</Text></Pressable>;
}

const s = StyleSheet.create({
  tabs: { paddingHorizontal: 16, gap: 8, paddingBottom: 10 },
  tab: { paddingHorizontal: 14, height: 38, borderRadius: 10, justifyContent: "center", backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  tabOn: { backgroundColor: C.ink, borderColor: C.ink },
  tabT: { color: C.ink, fontSize: 15, fontWeight: "600" },
  tabTOn: { color: C.bg },
  search: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 12, height: 44, borderWidth: 1, borderColor: C.line },
  searchIn: { flex: 1, color: C.ink, fontSize: 16, paddingVertical: 0 },
  chips: { paddingHorizontal: 16, gap: 6, paddingVertical: 10, alignItems: "center" },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingHorizontal: 12, height: 32, justifyContent: "center" },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.ink, fontSize: 13 },
  sep: { width: 1, height: 20, backgroundColor: C.line, marginHorizontal: 4 },
  count: { color: C.dim, fontSize: 12, marginBottom: 6 },
  h: { color: C.accent, fontSize: 12, fontWeight: "700", letterSpacing: 0.8, marginTop: 14, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  artist: { color: C.dim, fontSize: 13 },
  album: { color: C.ink, fontSize: 16, fontWeight: "600", marginTop: 1 },
  meta: { color: "#7d7268", fontSize: 12, marginTop: 2 },
  fab: { position: "absolute", right: 16, height: 50, borderRadius: 25, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
});
