import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { Rec } from "./src/types";
import { blankRec } from "./src/logic";
import { useCollection } from "./src/store";
import { useCovers } from "./src/covers";
import Dashboard from "./src/Dashboard";
import Catalog, { Filter } from "./src/Catalog";
import Scanner from "./src/Scanner";
import Profile from "./src/Profile";
import RecordSheet, { Open } from "./src/RecordSheet";
import { C, serif } from "./src/theme";

type TabKey = "home" | "list" | "scan" | "me";
const TABS: { k: TabKey; icon: any; label: string }[] = [
  { k: "home", icon: "speedometer-outline", label: "Panel" }, { k: "list", icon: "albums-outline", label: "Katalog" },
  { k: "scan", icon: "barcode-outline", label: "Skanuj" }, { k: "me", icon: "options-outline", label: "Profil" }];

function Main() {
  const ins = useSafeAreaInsets();
  const col = useCollection();
  const { covers, forget } = useCovers(col.recs, col.photos);
  const [tab, setTab] = useState<TabKey>("home");
  const [filter, setFilter] = useState<Filter>({ tab: "OWNED" });
  const [open, setOpen] = useState<Open | null>(null);
  const bottom = 64 + ins.bottom;

  const openRec = (r: Rec, buy = false, extra?: Partial<Rec>) => setOpen({ rec: { ...r, ...(extra ?? {}) }, buy });
  const add = (p: Partial<Rec> = {}) => setOpen({ rec: blankRec(col.nextId(), p), isNew: true });
  const commit = (r: Rec) => {
    const before = col.recs.find(x => x.id === r.id);
    if (before && (before.artist !== r.artist || before.album !== r.album)) forget(r.id);   // nowy tytuł = nowa okładka
    col.upsert(r);
  };
  const title = useMemo(() => ({ home: "Projekt 108++", list: "Katalog", scan: "Skaner", me: "Profil" }[tab]), [tab]);

  if (!col.ready) return <View style={[st.wrap, { justifyContent: "center" }]}><ActivityIndicator color={C.accent} /></View>;
  return (
    <View style={st.wrap}>
      <StatusBar style="light" />
      {tab !== "scan" && <Text style={[st.h1, { paddingTop: ins.top + 10 }]}>{title}</Text>}
      <View style={{ flex: 1 }}>
        {tab === "home" && <Dashboard recs={col.recs} bottom={bottom} onGo={f => { setFilter(f); setTab("list"); }} />}
        {tab === "list" && <Catalog recs={col.recs} photos={col.photos} covers={covers} filter={filter} setFilter={setFilter} onOpen={r => openRec(r)} onAdd={() => add()} bottom={bottom} />}
        {tab === "scan" && <Scanner recs={col.recs} bottom={bottom} active={tab === "scan" && !open} onOpen={openRec} onAdd={add} />}
        {tab === "me" && <Profile recs={col.recs} photos={col.photos} onReplace={col.replaceAll} bottom={bottom} />}
      </View>
      <View style={[st.bar, { paddingBottom: ins.bottom + 6 }]}>
        {TABS.map(t => (
          <Pressable key={t.k} style={st.tab} onPress={() => setTab(t.k)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.k }}>
            <Ionicons name={t.icon} size={24} color={tab === t.k ? C.accent : C.dim} />
            <Text style={[st.tabT, tab === t.k && { color: C.accent }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      <RecordSheet key={open ? `${open.rec.id}-${open.buy ? 1 : 0}-${open.isNew ? 1 : 0}` : "none"} open={open} recs={col.recs} photo={open ? col.photos[open.rec.id] : undefined} cover={open ? covers[open.rec.id] : undefined}
        onCommit={commit} onPhoto={col.setPhoto} onClose={() => setOpen(null)} />
    </View>
  );
}

export default function App() { return <SafeAreaProvider><Main /></SafeAreaProvider>; }

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  h1: { color: C.ink, fontFamily: serif, fontSize: 28, fontWeight: "700", paddingHorizontal: 16, paddingBottom: 12 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", backgroundColor: "#13100ef5", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  tab: { flex: 1, alignItems: "center", gap: 2 },
  tabT: { color: C.dim, fontSize: 11, fontWeight: "600" },
});
