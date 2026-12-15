import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { studioMessage, whatsappHref } from "../../src/data/contact.ts";
import { APROBADO_POR_DOCTOR, TREATMENT_OPTIONS } from "../../src/data/studioTreatments.ts";
import { REGION_OPTIONS } from "../../src/lib/studio/regions.ts";

const catalog = readFileSync(new URL("../../src/data/treatments.ts", import.meta.url), "utf8");
const slugs = new Set([...catalog.matchAll(/^\s+slug: "([^"]+)"/gm)].map((m) => m[1]));

test("cada zona tiene entrada y solo apunta a tratamientos del catálogo", () => {
  assert.deepEqual(Object.keys(TREATMENT_OPTIONS).sort(), REGION_OPTIONS.map((r) => r.id).sort());
  assert.ok(slugs.size >= 5);
  for (const [region, list] of Object.entries(TREATMENT_OPTIONS))
    for (const slug of list) assert.ok(slugs.has(slug), `${region}: ${slug} no existe en el catálogo`);
});

test("las opciones no se publican hasta que las apruebe el doctor", () => {
  assert.equal(APROBADO_POR_DOCTOR, false);
});

test("el mensaje de WhatsApp lista las zonas y no lleva fotos", () => {
  const text = studioMessage(["Labios", "Ojeras"]);
  assert.match(text, /Labios, Ojeras/);
  assert.doesNotMatch(text, /data:|blob:|base64/i);
  assert.ok(whatsappHref(text).startsWith("https://wa.me/"));
  assert.match(studioMessage([]), /valoración/);
});
