import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

/** Zdjęcie własnego egzemplarza z galerii albo aparatu – kwadrat, zmniejszony do 420 px. */
export async function pickPhoto(fromCamera: boolean): Promise<string | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 };
  if (fromCamera) {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return null;
  }
  const r = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled || !r.assets?.[0]) return null;
  const out = await manipulateAsync(r.assets[0].uri, [{ resize: { width: 420 } }], { compress: 0.8, format: SaveFormat.JPEG, base64: true });
  return out.base64 ? "data:image/jpeg;base64," + out.base64 : null;
}
