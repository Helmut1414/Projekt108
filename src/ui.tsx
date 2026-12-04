import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import type { Rec, Status } from "./types";
import { C, serif } from "./theme";

/** Okładka: własne zdjęcie > okładka z katalogu > narysowana płyta. */
export function Cover({ rec, photo, url, size, style }: { rec: Pick<Rec, "artist" | "album" | "zone">; photo?: string; url?: string; size: number; style?: ViewStyle }) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = photo || (url && failed !== url ? url : "");
  const hue = [...(rec.artist + rec.album)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <View style={[{ width: size, height: size, borderRadius: Math.max(4, size / 18), overflow: "hidden", backgroundColor: "#0b0908" }, style]}>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <View style={{ width: size * 0.9, height: size * 0.9, borderRadius: size, backgroundColor: "#1b1715", borderWidth: 1, borderColor: "#2c2622", alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size, borderWidth: 1, borderColor: "#2c2622" }} />
          <View style={{ position: "absolute", width: size * 0.34, height: size * 0.34, borderRadius: size, backgroundColor: `hsl(${hue},45%,42%)`, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: Math.max(3, size * 0.04), height: Math.max(3, size * 0.04), borderRadius: size, backgroundColor: "#0b0908" }} />
          </View>
        </View>
      </View>
      {!!src && <Image source={{ uri: src }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" transition={150}
        onError={() => !photo && setFailed(url ?? null)} />}
    </View>
  );
}

export function Seg<T extends string | null>({ options, value, onChange }: { options: { k: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.seg}>
      {options.map(o => (
        <Pressable key={String(o.k)} onPress={() => onChange(o.k)} style={[s.segItem, value === o.k && s.segOn]} accessibilityRole="button" accessibilityState={{ selected: value === o.k }}>
          <Text style={[s.segT, value === o.k && s.segTOn]} numberOfLines={1}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Field({ label, value, onChange, placeholder, numeric, multiline, half }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean; multiline?: boolean; half?: boolean;
}) {
  return (
    <View style={[s.field, half && { flex: 1 }]}>
      <Text style={s.fieldL}>{label}</Text>
      <TextInput style={[s.input, multiline && { height: 84, textAlignVertical: "top", paddingTop: 10 }]} value={value} onChangeText={onChange}
        placeholder={placeholder} placeholderTextColor="#6f655c" keyboardType={numeric ? "decimal-pad" : "default"} multiline={multiline} />
    </View>
  );
}

const STATUS_STYLE: Record<Status, [string, string]> = {
  OWNED: [C.ok, "Mam"], WANT: [C.accent, "Szukam"], PLUS_A: [C.dim, "++ A"], PLUS_B: [C.dim, "++ B"], REJECTED: [C.bad, "Odrzucona"],
};
export function StatusPill({ status }: { status: Status }) {
  const [c, t] = STATUS_STYLE[status];
  return <View style={[s.pill, { borderColor: c }]}><Text style={[s.pillT, { color: c }]}>{t}</Text></View>;
}
export function Tag({ text, color }: { text: string; color: string }) {
  return <View style={[s.tag, { backgroundColor: color + "26" }]}><Text style={[s.tagT, { color }]}>{text}</Text></View>;
}
export function Nota({ v, big }: { v: number | null; big?: boolean }) {
  const c = v == null ? C.dim : v >= 90 ? C.ok : v >= 78 ? C.ink : C.bad;
  return <Text style={[{ color: c, fontFamily: serif, fontWeight: "700", fontSize: big ? 30 : 18 }]}>{v ?? "–"}</Text>;
}
export function Bar({ value, max, color = C.accent, mark }: { value: number; max: number; color?: string; mark?: [number, number] }) {
  return (
    <View style={s.bar}>
      {mark && <View style={[s.band, { left: `${mark[0]}%`, width: `${mark[1] - mark[0]}%` }]} />}
      <View style={[s.fill, { width: `${Math.min(100, (100 * value) / Math.max(1, max))}%`, backgroundColor: color }]} />
    </View>
  );
}

export const s = StyleSheet.create({
  seg: { flexDirection: "row", backgroundColor: C.bg, borderRadius: 12, padding: 3, borderWidth: 1, borderColor: C.line },
  segItem: { flex: 1, paddingVertical: 9, paddingHorizontal: 6, borderRadius: 9, alignItems: "center" },
  segOn: { backgroundColor: C.accent },
  segT: { color: C.ink, fontSize: 14 },
  segTOn: { color: C.accentInk, fontWeight: "700" },
  field: { marginBottom: 12 },
  fieldL: { color: C.dim, fontSize: 12, fontWeight: "600", letterSpacing: 0.4, marginBottom: 5 },
  input: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 10, color: C.ink, fontSize: 16, paddingHorizontal: 12, minHeight: 46 },
  pill: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" },
  pillT: { fontSize: 11, fontWeight: "700" },
  tag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginRight: 5, marginTop: 4 },
  tagT: { fontSize: 11, fontWeight: "700" },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.bg, overflow: "hidden", marginTop: 10 },
  band: { position: "absolute", top: 0, bottom: 0, backgroundColor: "#6cc79a33" },
  fill: { height: "100%", borderRadius: 4 },
  card: { backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12 },
  h2: { color: C.ink, fontFamily: serif, fontSize: 19, fontWeight: "700" },
  small: { color: C.dim, fontSize: 13, lineHeight: 19 },
  btn: { backgroundColor: C.accent, borderRadius: 14, height: 50, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  btnT: { color: C.accentInk, fontWeight: "700", fontSize: 16 },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.line },
});
