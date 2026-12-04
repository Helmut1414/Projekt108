# Projekt 108++ – aplikacja na Androida

Katalog kolekcji winyli: rdzeń 108 płyt (74 globalne / 34 polskie), lista zakupów, sekcja „++”, odrzucone.
Panel postępu, karta każdej płyty (wydanie, cena, stan Goldmine, notatki, tło/skupienie, No Blind Buys),
przycisk „Kupiono”, walidator reguł, skaner kodów kreskowych, okładki z MusicBrainz albo własne zdjęcie,
kopia zapasowa JSON/CSV.

## Budowanie (tak samo jak Discworld Shelf)
W folderze `p108`, w oknie `cmd`:
```
npm install
set EAS_NO_VCS=1
eas build -p android --profile preview
```
To nowy projekt: na pytanie o utworzenie projektu i o klucz Android odpowiedz `y`.
Po zakończeniu otwórz link na telefonie i zainstaluj plik `.apk`.

## Dane
Wszystko jest zapisane tylko w telefonie. Kopię robisz w zakładce Profil → „Zapisz kopię (JSON)”.
`npx tsx scripts/check.ts` sprawdza bilans 108, walidator reguł i dopasowanie skanów.
