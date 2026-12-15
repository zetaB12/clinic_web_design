import assert from "node:assert/strict";
import { test } from "node:test";
import { warpLips } from "../../src/lib/studio/lipsWarp.ts";

const W = 200;
const H = 200;
const at = (i: number) => ({ 61: [70, 100], 291: [130, 100], 0: [100, 92], 17: [100, 108] })[i] ?? [100, 100];
const landmarks = Array.from({ length: 468 }, (_, i) => ({ x: at(i)[0] / W, y: at(i)[1] / H }));

/** Imagen gris con una banda oscura (el "labio") de 16 px de alto en el centro. */
const picture = () => {
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 92; y < 108; y++) for (let x = 80; x < 120; x++) data.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 3);
  return data;
};
const bandHeight = (data: Uint8ClampedArray) => {
  let n = 0;
  for (let y = 0; y < H; y++) if (data[(y * W + 100) * 4] < 128) n++;
  return n;
};

test("los labios crecen alrededor de su centro", () => {
  const before = picture();
  const after = warpLips(before, W, H, landmarks, 0.2);
  assert.ok(bandHeight(after) > bandHeight(before) * 1.1, `${bandHeight(before)} -> ${bandHeight(after)}`);
  assert.ok(bandHeight(after) < bandHeight(before) * 1.35);
});

test("no toca lo que está lejos de la boca ni cambia el original", () => {
  const before = picture();
  const copy = Uint8ClampedArray.from(before);
  const after = warpLips(before, W, H, landmarks, 0.2);
  assert.deepEqual(before, copy);
  for (const [x, y] of [[5, 5], [195, 195], [100, 20], [100, 180], [10, 100]]) {
    const o = (y * W + x) * 4;
    assert.deepEqual([...after.slice(o, o + 4)], [...before.slice(o, o + 4)]);
  }
});

test("con volumen 0 la imagen no cambia", () => {
  const before = picture();
  assert.deepEqual(warpLips(before, W, H, landmarks, 0), before);
});

import { glossLips } from "../../src/lib/studio/lipsWarp.ts";
import { LIPS_INNER, LIPS_OUTER } from "../../src/lib/studio/regions.ts";

// Boca sintética: contorno exterior e interior elípticos alrededor de (100, 100).
const mouth = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5 }));
const ellipse = (ids: number[], rx: number, ry: number) =>
  ids.forEach((id, n) => {
    const t = (n / ids.length) * Math.PI * 2;
    mouth[id] = { x: (100 + rx * Math.cos(t)) / W, y: (100 + ry * Math.sin(t)) / H };
  });
ellipse(LIPS_OUTER, 30, 8);
ellipse(LIPS_INNER, 20, 0.5);
Object.assign(mouth, { 61: { x: 70 / W, y: 0.5 }, 291: { x: 130 / W, y: 0.5 }, 0: { x: 0.5, y: 92 / H }, 17: { x: 0.5, y: 108 / H }, 14: { x: 0.5, y: 101 / H } });

const pink = () => {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) data.set([200, 120, 120, 255], i * 4);
  return data;
};
const lum = (d: Uint8ClampedArray, x: number, y: number) => d[(y * W + x) * 4] + d[(y * W + x) * 4 + 1] + d[(y * W + x) * 4 + 2];

test("el brillo aclara el centro del labio inferior y no toca lo lejano", () => {
  const before = pink();
  const after = glossLips(before, W, H, mouth, 0.2, 0.5);
  assert.ok(lum(after, 100, 105) > lum(before, 100, 105) + 15, "reflejo");
  for (const [x, y] of [[5, 5], [100, 40], [100, 170], [190, 100]]) {
    const o = (y * W + x) * 4;
    assert.deepEqual([...after.slice(o, o + 4)], [...before.slice(o, o + 4)]);
  }
});

test("con intensidad 0 el brillo no cambia nada", () => {
  const before = pink();
  assert.deepEqual(glossLips(before, W, H, mouth, 0.2, 0), before);
});
