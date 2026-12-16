import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, UserIcon } from "@phosphor-icons/react";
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
  const start = useRef<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (n === 0) return null;
  const doc = TEAM[active];
  const many = n > 1;

  /** Saca la carta de arriba hacia un lado y muestra la del índice dado. */
  const draw = (to: number, dir: number) => {
    if (!many || out || to === active) return;
    setDrag(0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setActive(to);
    setOut(dir);
    timer.current = window.setTimeout(() => {
      setActive(to);
      setOut(0);
    }, FLING_MS);
  };
  const next = (dir = -1) => draw((active + 1) % n, dir);
  const prev = () => draw((active - 1 + n) % n, 1);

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
                  className={`tm-card${top ? " is-top" : ""}${top && drag ? " is-drag" : ""}${top && out ? " is-out" : ""}`}
                  style={{ transform, zIndex: n - pos }}
                  aria-hidden={!top}
                  onClick={top ? undefined : () => draw(k, -1)}
                  onPointerDown={
                    top && many
                      ? (e) => {
                          if (out) return;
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
                </article>
              );
            })}
          </div>
          {many && (
            <div className="tm-nav">
              <button type="button" onClick={prev} aria-label="Médico anterior">
                <ArrowLeftIcon size={20} aria-hidden="true" />
              </button>
              <span>{active + 1} / {n}</span>
              <button type="button" onClick={() => next()} aria-label="Médico siguiente">
                <ArrowRightIcon size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
