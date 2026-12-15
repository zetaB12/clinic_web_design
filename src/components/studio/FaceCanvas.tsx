import { useEffect, useRef } from "react";
import { REGION_OPTIONS, type Polygon, type RegionId } from "../../lib/studio/regions";
import type { Point } from "../../lib/studio/photoQuality";

export default function FaceCanvas({
  photo,
  landmarks,
  selected,
  showPoints,
}: {
  photo: HTMLCanvasElement;
  landmarks: Point[];
  selected: RegionId[];
  showPoints: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = photo.width;
    canvas.height = photo.height;
    ctx.drawImage(photo, 0, 0);

    const unit = photo.width / 500;
    const trace = (polygon: Polygon) => {
      polygon.forEach((i, n) => {
        const { x, y } = landmarks[i];
        if (n === 0) ctx.moveTo(x * canvas.width, y * canvas.height);
        else ctx.lineTo(x * canvas.width, y * canvas.height);
      });
      ctx.closePath();
    };

    ctx.lineWidth = 1.5 * unit;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#bfa27a";
    ctx.fillStyle = "rgba(191, 162, 122, 0.32)";
    for (const region of REGION_OPTIONS) {
      if (!selected.includes(region.id)) continue;
      ctx.beginPath();
      [...region.polygons, ...region.holes].forEach(trace);
      // evenodd solo recorta huecos; en labios anularía el relleno donde se cruzan.
      ctx.fill(region.holes.length ? "evenodd" : "nonzero");
      ctx.stroke();
    }

    if (showPoints) {
      ctx.fillStyle = "#f5f0e9";
      for (const { x, y } of landmarks) {
        ctx.fillRect(x * canvas.width - unit / 2, y * canvas.height - unit / 2, unit, unit);
      }
    }
  }, [photo, landmarks, selected, showPoints]);

  return (
    <canvas
      ref={ref}
      className="st-canvas"
      role="img"
      aria-label="Tu foto con las zonas seleccionadas resaltadas"
    />
  );
}
