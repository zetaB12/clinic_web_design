import { useEffect, useRef, useState } from "react";
import { UserIcon } from "@phosphor-icons/react";
import { bookingHref } from "../data/contact";
import { TEAM } from "../data/team";
import "../assets/team.css";

const FLING_MS = 320;
const THRESHOLD = 80;

export default function Team() {
  const n = TEAM.length;
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState(0);
  const [out, setOut] = useState(0); // -1 sale por la izquierda, 1 por la derecha
  const [pull, setPull] = useState(-1); // carta de atrás que se está sacando
  const start = useRef<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (n === 0) return null;
  const doc = TEAM[active];
  const many = n > 1;

  /** Saca la carta de arriba hacia un lado y muestra la del índice dado. */
  const draw = (to: number, dir: number) => {
    if (!many || out || pull >= 0 || to === active) return;
    setDrag(0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setActive(to);
    setOut(dir);
    timer.current = window.setTimeout(() => {
      setActive(to);
      setOut(0);
    }, FLING_MS);
  };
  /** Sube una carta de atrás hasta sacarla de la baraja y luego la pone al frente. */
  const pick = (k: number) => {
    if (out || pull >= 0) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setActive(k);
    setPull(k);
    timer.current = window.setTimeout(() => {
      setActive(k);
      setPull(-1);
    }, FLING_MS);
  };
  const next = (dir = -1) => draw((active + 1) % n, dir);

  const release = (commit: boolean) => {
    if (start.current === null) return;
    start.current = null;
    if (commit && Math.abs(drag) > THRESHOLD) next(Math.sign(drag));
    else setDrag(0);
  };

  return (
    <section className="tm" id="equipo" aria-labelledby="tm-title">
      <span className="tm-mark" aria-hidden="true">R</span>
      <div className="tm-wrap">
        <div className="tm-copy">
          <p className="tm-eyebrow">Nuestro equipo médico</p>
          <h2 id="tm-title">Medicina estética en manos de médicos</h2>
          <div className="tm-info" key={active} aria-live="polite">
            <h3>{doc.name}</h3>
            <p>{doc.bio}</p>
          </div>
          <a className="tm-cta" href={bookingHref} target="_blank" rel="noopener noreferrer">
            Agenda tu valoración
          </a>
        </div>

        <div className="tm-side">
          <div className="tm-deck">
            {TEAM.map((d, k) => {
              const pos = (k - active + n) % n;
              const top = pos === 0;
              let transform = `translateX(${pos * 34}px) rotate(${pos * 4}deg) scale(${1 - pos * 0.05})`;
              if (top && out) transform = `translateX(${out * 115}%) rotate(${out * 16}deg)`;
              else if (top && drag) transform = `translateX(${drag}px) rotate(${drag / 22}deg)`;
              return (
                <article
                  key={d.name}
                  className={`tm-card${top ? " is-top" : ""}${top && drag ? " is-drag" : ""}${top && out ? " is-out" : ""}${k === pull ? " is-pull" : ""}`}
                  style={{ transform, zIndex: n - pos }}
                  data-pos={pos}
                  aria-hidden={!top}
                  onClick={top ? undefined : () => pick(k)}
                  onPointerDown={
                    top && many
                      ? (e) => {
                          if (out || pull >= 0) return;
                          start.current = e.clientX;
                          e.currentTarget.setPointerCapture(e.pointerId);
                        }
                      : undefined
                  }
                  onPointerMove={(e) => {
                    if (top && start.current !== null) setDrag(e.clientX - start.current);
                  }}
                  onPointerUp={() => release(true)}
                  onPointerCancel={() => release(false)}
                >
                  <div className="tm-face">
                  <div className="tm-photo">
                    {d.photo ? (
                      <img src={`${import.meta.env.BASE_URL}${d.photo}`} alt={d.name} loading="lazy" decoding="async" draggable={false} />
                    ) : (
                      <UserIcon size={112} weight="thin" aria-hidden="true" />
                    )}
                  </div>
                  <div className="tm-card-info">
                    <p className="tm-role">{d.role}</p>
                    <p className="tm-name">{d.name}</p>
                    <p className="tm-summary">{d.summary}</p>
                  </div>
                  {many &&
                    ["left", "right"].map((side) => (
                      <svg key={side} className={`tm-cue is-${side}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 3l8 7 8-7" />
                        <path d="M4 12l8 7 8-7" />
                      </svg>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
          {many && <p className="tm-hint">Desliza para conocer al equipo</p>}
          {many && (
            <div className="tm-nav">
              <span className="tm-dots">
                {TEAM.map((d, k) => (
                  <button
                    key={d.name}
                    type="button"
                    className="tm-dot"
                    aria-label={`Ver a ${d.name}`}
                    aria-current={k === active}
                    onClick={() => k !== active && pick(k)}
                  />
                ))}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
