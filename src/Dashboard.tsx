import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Rec } from "./types";
import { LIMIT, PRICE_MAX, ROLE_BAND, stats } from "./logic";
import { Bar, s as u } from "./ui";
import { C, serif } from "./theme";
import type { Filter } from "./Catalog";

export default function Dashboard({ recs, onGo, bottom }: { recs: Rec[]; onGo: (f: Filter) => void; bottom: number }) {
  const st = stats(recs);
  const m = st.money;
  const alerts: string[] = [];
  if (st.core > LIMIT) alerts.push(`Rdzeń ma ${st.core} płyt – o ${st.core - LIMIT} za dużo.`);
  (["G", "PL"] as const).forEach(z => { if (st[z].total > st[z].target) alerts.push(`Strefa ${z === "G" ? "globalna" : "polska"}: ${st[z].total} z celu ${st[z].target}.`); });

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 20 }}>
      {alerts.map(a => (
        <View key={a} style={[u.card, { borderColor: C.warn, flexDirection: "row", gap: 10 }]}>
          <Ionicons name="warning-outline" size={20} color={C.warn} /><Text style={[u.small, { color: C.warn, flex: 1 }]}>{a}</Text>
        </View>
      ))}

      <Pressable style={u.card} onPress={() => onGo({ tab: "OWNED" })}>
        <Text style={s.kicker}>RDZEŃ 108</Text>
        <View style={s.row}>
          <Text style={s.big}>{st.owned}<Text style={s.of}> / {LIMIT}</Text></Text>
          <Text style={s.right}>{Math.round((100 * st.owned) / LIMIT)}% · {st.want} do zdobycia</Text>
        </View>
        <Bar value={st.owned} max={LIMIT} />
      </Pressable>

      <View style={s.two}>
        {(["G", "PL"] as const).map(z => (
          <Pressable key={z} style={[u.card, { flex: 1 }]} onPress={() => onGo({ tab: z })}>
            <Text style={s.kicker}>{z === "G" ? "GLOBALNE" : "POLSKIE"}</Text>
            <Text style={s.mid}>{st[z].owned}<Text style={s.of}> / {st[z].target}</Text></Text>
            <Bar value={st[z].owned} max={st[z].target} color={z === "G" ? C.g : C.pl} />
            <Text style={[u.small, { marginTop: 8 }]}>{st[z].total - st[z].owned} do zdobycia</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={u.card} onPress={() => onGo({ tab: "OWNED", unset: true })}>
        <Text style={s.kicker}>PROFIL: TŁO / SKUPIENIE</Text>
        {st.role.pct == null ? (
          <Text style={[u.small, { marginTop: 6 }]}>Żadna płyta nie jest jeszcze oznaczona. Oznacz każdą płytę rdzenia jako „tło” albo „skupienie”, a tu zobaczysz, czy trzymasz cel {ROLE_BAND[0]}–{ROLE_BAND[1]}% tła.</Text>
        ) : (
          <>
            <View style={s.row}>
              <Text style={s.mid}>{st.role.pct}%<Text style={s.of}> tła</Text></Text>
              <Text style={[s.right, { color: st.role.pct >= ROLE_BAND[0] && st.role.pct <= ROLE_BAND[1] ? C.ok : C.warn }]}>
                cel {ROLE_BAND[0]}–{ROLE_BAND[1]}%</Text>
            </View>
            <Bar value={st.role.pct} max={100} color={C.ok} mark={[ROLE_BAND[0], ROLE_BAND[1]]} />
          </>
        )}
        {st.role.unset > 0 && <Text style={[s.link, { marginTop: 10 }]}>Bez oznaczenia: {st.role.unset} z {st.core} →</Text>}
      </Pressable>

      <View style={u.card}>
        <Text style={s.kicker}>FINANSE</Text>
        <View style={s.row}>
          <Text style={s.mid}>£{m.gbp.toFixed(2)}</Text>
          <Text style={s.right}>{m.gbpN} płyt z ceną{m.avg != null ? ` · śr. £${m.avg.toFixed(2)}` : ""}</Text>
        </View>
        {m.plnN > 0 && <Text style={[u.small, { marginTop: 4 }]}>Do tego {m.pln.toFixed(2)} zł ({m.plnN} płyt) – liczone osobno, bez przeliczania kursu.</Text>}
        <Text style={[u.small, { marginTop: 8, color: m.over.length ? C.warn : C.dim }]}>
          {m.over.length ? `Ponad limit £${PRICE_MAX}: ${m.over.map(r => r.album).join(", ")}` : `Żadna płyta nie przekracza limitu £${PRICE_MAX}.`}
        </Text>
        <Text style={[u.small, { marginTop: 4 }]}>Cenę ma tylko {m.gbpN + m.plnN} z {st.physical} płyt na półce – uzupełniaj ją w karcie płyty.</Text>
      </View>

      <View style={s.two}>
        <Pressable style={[u.card, { flex: 1 }]} onPress={() => onGo({ tab: "PLUS" })}>
          <Text style={s.kicker}>PÓŁKA</Text>
          <Text style={s.mid}>{st.physical}<Text style={s.of}> LP</Text></Text>
          <Text style={[u.small, { marginTop: 6 }]}>{st.owned} rdzeń + {st.plusA + st.plusB} w ++</Text>
        </Pressable>
        <Pressable style={[u.card, { flex: 1 }]} onPress={() => onGo({ tab: "G", todo: true })}>
          <Text style={s.kicker}>DO ODSŁUCHU</Text>
          <Text style={s.mid}>{st.todo}</Text>
          <Text style={[u.small, { marginTop: 6 }]}>No Blind Buys: test 2 utworów przed zakupem</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  kicker: { color: C.accent, fontSize: 11, fontWeight: "700", letterSpacing: 1.1 },
  row: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 4 },
  big: { color: C.ink, fontFamily: serif, fontSize: 44, fontWeight: "700", lineHeight: 50 },
  mid: { color: C.ink, fontFamily: serif, fontSize: 30, fontWeight: "700", marginTop: 4 },
  of: { color: C.dim, fontSize: 17, fontWeight: "400" },
  right: { color: C.dim, fontSize: 14, marginBottom: 8 },
  two: { flexDirection: "row", gap: 12 },
  link: { color: C.accent, fontSize: 14, fontWeight: "600" },
});
