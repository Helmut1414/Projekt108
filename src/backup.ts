import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import type { Rec } from "./types";
import { parseBackup, toCSV } from "./logic";

async function share(name: string, content: string, mimeType: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(content);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}
const stamp = () => new Date().toISOString().slice(0, 10);

export const exportJson = (recs: Rec[], photos: Record<number, string>) =>
  share(`projekt108-${stamp()}.json`, JSON.stringify({ app: "Projekt 108++", version: 1, exportedAt: new Date().toISOString(), recs, photos }), "application/json");
export const exportCsv = (recs: Rec[]) => share(`projekt108-${stamp()}.csv`, "\uFEFF" + toCSV(recs), "text/csv");

export async function importJson() {
  const r = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain", "*/*"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  return parseBackup(await new File(r.assets[0].uri).text());
}
