import assert from "node:assert/strict";
import { SEED } from "../src/seed";
import { blankRec, greyLabel, matchRelease, parseBackup, plLabel, stats, toCSV, validate } from "../src/logic";

const s = stats(SEED);
assert.equal(s.owned, 32); assert.equal(s.want, 76); assert.equal(s.core, 108);
assert.deepEqual([s.G.owned, s.G.total], [29, 74]); assert.deepEqual([s.PL.owned, s.PL.total], [3, 34]);
assert.equal(s.plusA, 9); assert.equal(s.plusB, 9); assert.equal(s.physical, 50); assert.equal(s.rejected, 16);
assert.equal(s.todo, 18);
assert.equal(s.money.gbpN, 3); assert.equal(s.money.gbp.toFixed(2), "60.04"); assert.equal(s.money.over.length, 0);
assert.equal(new Set(SEED.map(r => r.id)).size, SEED.length);

assert.equal(greyLabel("WaxTime Records"), "WaxTime"); assert.equal(greyLabel("DOL"), "DOL"); assert.equal(greyLabel("Jazz Wax"), "Jazz Wax");
assert.equal(greyLabel("Dolby Records"), null); assert.equal(greyLabel("Blue Note Classic Vinyl"), null);
assert.ok(plLabel("Warner / Polskie Nagrania")); assert.ok(plLabel("GAD Records")); assert.ok(!plLabel("Ninja Tune / NoPaper"));

const want = SEED.find(r => r.album === "Moon Safari")!;
assert.deepEqual(validate({ ...want, status: "OWNED", price: 24, currency: "GBP" }, SEED, "WANT"), []);   // normalny zakup: brak ostrzeżeń
const w1 = validate({ ...want, status: "OWNED", price: 39.99, currency: "GBP", label: "WaxTime" }, SEED, "WANT").map(x => x.level);
assert.deepEqual(w1, ["bad", "warn"]);
const komeda = blankRec(999, { artist: "Krzysztof Komeda", album: "Astigmatic", zone: "PL" });
assert.ok(validate(komeda, SEED).some(w => w.text.includes("odrzucona")));            // odrzucona wraca – ostrzeżenie
assert.ok(validate(komeda, SEED).some(w => w.text.includes("przekroczy 108")));      // limit – tylko ostrzeżenie
const sade = SEED.find(r => r.album === "Lovers Rock")!;
assert.deepEqual(validate({ ...sade, notes: "x" }, SEED, "OWNED"), []);              // Twoje duble: edycja bez ostrzeżeń
assert.ok(validate(blankRec(998, { artist: "Sade", album: "Promise", status: "WANT" }), SEED).some(w => w.text.startsWith("Dubel")));
assert.ok(validate(blankRec(997, { artist: "Queen", album: "Greatest Hits" }), SEED).some(w => w.level === "bad"));
assert.ok(validate({ ...SEED.find(r => r.album === "Blues")!, status: "OWNED", source: "Amazon UK" }, SEED, "WANT").some(w => w.text.includes("Amazon UK")));
const beh = SEED.find(r => r.artist === "Behemoth")!;
assert.equal(beh.status, "PLUS_A");
assert.ok(validate({ ...beh, status: "OWNED" }, SEED, "PLUS_A").some(w => w.text.includes("108")));

assert.equal(matchRelease("Air", "Moon Safari", SEED)?.status, "WANT");
assert.equal(matchRelease("Sade", "Love Deluxe", SEED)?.status, "OWNED");
assert.equal(matchRelease("Khruangbin", "Con Todo El Mundo", SEED)?.status, "REJECTED");
assert.equal(matchRelease("Miles Davis", "Kind of Blue (Legacy Edition)", SEED)?.album, "Kind of Blue");
assert.equal(matchRelease("Pink Floyd", "The Dark Side of the Moon", SEED)?.status, "WANT");
assert.equal(matchRelease("Queen", "Innuendo", SEED), undefined);
assert.equal(matchRelease("Dżem", "Cegła", SEED)?.status, "WANT");

const csv = toCSV(SEED); assert.equal(csv.split("\n").length, SEED.length + 1);
const back = parseBackup(JSON.stringify({ recs: SEED, photos: { 1: "x" } }));
assert.equal(back.recs.length, SEED.length); assert.equal(back.photos[1], "x");
assert.throws(() => parseBackup('{"foo":1}'));
console.log("all checks passed");
