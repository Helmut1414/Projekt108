export type Status = "OWNED" | "WANT" | "PLUS_A" | "PLUS_B" | "REJECTED";
export type Zone = "G" | "PL";
/** No Blind Buys: "" not applicable, TODO = do odsłuchu w sieci, OK = zatwierdzone do zakupu */
export type Test = "" | "TODO" | "OK";
export type Role = "tlo" | "skupienie" | null;
export type Currency = "GBP" | "PLN";

export type Rec = {
  id: number;
  nota: number | null;
  artist: string;
  album: string;
  style: string;
  zone: Zone;
  status: Status;
  label: string;      // wydanie / label (posiadane) albo wymagany label (lista zakupów)
  reason: string;     // powód przeniesienia do ++ albo odrzucenia
  price: number | null;
  currency: Currency | null;
  code: string;       // ASIN / Discogs / kod kreskowy
  notes: string;
  test: Test;
  role: Role;
  year: string;
  catno: string;
  media: string;      // stan płyty (Goldmine)
  sleeve: string;     // stan okładki (Goldmine)
  source: string;     // gdzie kupiona
};

export const STATUS_LABEL: Record<Status, string> = {
  OWNED: "Rdzeń – posiadana",
  WANT: "Do zdobycia",
  PLUS_A: "++ przesunięta z rdzenia",
  PLUS_B: "++ pod kreską / weto",
  REJECTED: "Odrzucona",
};
export const GOLDMINE = ["M", "NM", "VG+", "VG", "G+", "G", "F", "P"];
export const SOURCES = ["Amazon UK", "Discogs", "Sklep PL", "Inne"];
