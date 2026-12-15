import assert from "node:assert/strict";
import { test } from "node:test";
import { detectFormat, loadPhoto, PhotoError } from "../../src/lib/studio/imageInput.ts";
import { checkQuality, guideHint, headAngles, type QualityThresholds } from "../../src/lib/studio/photoQuality.ts";
import { REGION_OPTIONS } from "../../src/lib/studio/regions.ts";

const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

test("detecta el formato real por sus primeros bytes", () => {
  assert.equal(detectFormat(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "jpeg");
  assert.equal(detectFormat(bytes("\x89PNG\r\n\x1a\n")), "png");
  assert.equal(detectFormat(bytes("RIFF0000WEBPVP8 ")), "webp");
  assert.equal(detectFormat(bytes("\0\0\0\x18ftypheic\0\0\0\0mif1heic")), "heic");
  assert.equal(detectFormat(bytes("\0\0\0\x18ftypmif1\0\0\0\0mif1heic")), "heic");
  assert.equal(detectFormat(bytes("\0\0\0\x18ftypmif1\0\0\0\0mif1avif")), "unknown");
  assert.equal(detectFormat(bytes("GIF89a")), "unknown");
});

test("rechaza archivos grandes o de formato no admitido", async () => {
  const limits = { maxBytes: 10, maxSide: 100 };
  const code = (c: string) => (e: unknown) => e instanceof PhotoError && e.code === c;
  await assert.rejects(loadPhoto(new Blob(["x".repeat(11)]), limits), code("too-large"));
  await assert.rejects(loadPhoto(new Blob(["GIF89a"]), limits), code("unsupported"));
});

const limits: QualityThresholds = {
  minImageSide: 480,
  minFaceRatio: 0.3,
  minFacePx: 200,
  maxYaw: 20,
  maxPitch: 20,
  maxRoll: 15,
  minBrightness: 60,
  maxBrightness: 215,
};
const face = [{ x: 0.25, y: 0.2 }, { x: 0.75, y: 0.8 }];
const good = { faces: [face], sourceWidth: 1000, sourceHeight: 1000, width: 1000, height: 1000, brightness: 120 };

/** Matriz 4x4 por columnas con un giro horizontal de `deg` grados. */
const yawMatrix = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return [Math.cos(r), 0, -Math.sin(r), 0, 0, 1, 0, 0, Math.sin(r), 0, Math.cos(r), 0, 0, 0, 0, 1];
};

test("acepta una foto correcta", () => {
  assert.deepEqual(checkQuality({ ...good, matrix: yawMatrix(5) }, limits), []);
});

test("explica por qué no sirve una foto", () => {
  assert.deepEqual(checkQuality({ ...good, faces: [] }, limits), ["no-face"]);
  assert.deepEqual(checkQuality({ ...good, faces: [face, face] }, limits), ["many-faces"]);
  assert.deepEqual(checkQuality({ ...good, sourceWidth: 300 }, limits), ["low-resolution"]);
  assert.deepEqual(checkQuality({ ...good, faces: [[{ x: 0.4, y: 0.4 }, { x: 0.5, y: 0.5 }]] }, limits), ["face-small"]);
  assert.deepEqual(checkQuality({ ...good, faces: [[{ x: -0.1, y: 0.2 }, { x: 0.6, y: 0.8 }]] }, limits), ["face-cut"]);
  assert.deepEqual(checkQuality({ ...good, matrix: yawMatrix(35) }, limits), ["turned"]);
  assert.deepEqual(checkQuality({ ...good, brightness: 30 }, limits), ["dark"]);
  assert.deepEqual(checkQuality({ ...good, brightness: 240 }, limits), ["bright"]);
});

test("guía la posición frente a la cámara", () => {
  // Video 640x480: el óvalo mide unos 269 px de ancho.
  const at = (width: number, cx = 0.5) => [[
    { x: cx - width / 1280, y: 0.2 },
    { x: cx + width / 1280, y: 0.8 },
  ]];
  const hint = (faces: ReturnType<typeof at>, matrix?: number[]) => guideHint(faces, matrix, 640, 480, limits);
  assert.equal(hint([]), "no-face");
  assert.equal(hint(at(120)), "far");
  assert.equal(hint(at(360)), "close");
  assert.equal(hint(at(260, 0.7)), "off-center");
  assert.equal(hint(at(260), yawMatrix(35)), "turned");
  assert.equal(hint(at(260), yawMatrix(0)), "ok");
});

test("calcula el giro de la cabeza", () => {
  assert.ok(Math.abs(headAngles(yawMatrix(35)).yaw - 35) < 0.001);
});

test("cada zona usa índices válidos y sin repetir", () => {
  assert.deepEqual(
    REGION_OPTIONS.map((r) => r.label),
    ["Frente", "Ojos y ojeras", "Nariz", "Labios", "Mejillas", "Mandíbula", "Piel"],
  );
  for (const region of REGION_OPTIONS) {
    for (const polygon of [...region.polygons, ...region.holes]) {
      assert.ok(polygon.length >= 3, region.id);
      assert.equal(new Set(polygon).size, polygon.length, `${region.id}: índice repetido`);
      assert.ok(polygon.every((i) => Number.isInteger(i) && i >= 0 && i < 468), region.id);
    }
  }
});
