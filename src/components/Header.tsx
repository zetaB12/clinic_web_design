import { bookingHref } from "../data/contact";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const NAV = [
  ["main", "Inicio"],
  ["nosotros", "Nosotros"],
  ["tratamientos", "Tratamientos"],
  ["resultados", "Resultados"],
  ["contacto", "Contacto"],
] as const;

// Dónde empieza cada entrada del menú, en orden de página. Lo que hay entre dos marcas
// (cinta, equipo, proceso, preguntas...) cuenta para la entrada anterior.
const STARTS = [
  ["nosotros", "nosotros"],
  ["tratamientos", "tratamientos"],
  ["resultados", "resultados"],
  ["ubicacion", "contacto"],
  ["contacto", "contacto"],
] as const;

/** La entrada activa es la de la última sección cuyo inicio ya pasó el 40% de la pantalla. */
const sectionAt = () => {
  const root = document.documentElement;
  if (window.scrollY + window.innerHeight >= root.scrollHeight - 4) return "contacto";
  let current = "main";
  for (const [id, entry] of STARTS) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) current = entry;
  }
  return current;
};

const Header = () => {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState<string>("main");
  const lockUntil = useRef(0);

  // Con el menú móvil abierto se bloquea el scroll y Escape lo cierra.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMenuOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Al hacer clic se marca de inmediato y no se recalcula hasta que termine el scroll suave.
  const pick = (id: string) => {
    setActive(id);
    lockUntil.current = performance.now() + 500;
  };

  useEffect(() => {
    // Fuera del inicio no hay secciones: ninguna entrada queda marcada.
    if (!isHome) {
      setActive("");
      return;
    }
    let raf = 0;
    let timer = 0;
    const update = () => {
      raf = 0;
      const wait = lockUntil.current - performance.now();
      clearTimeout(timer);
      if (wait > 0) timer = window.setTimeout(update, wait);
      else setActive(sectionAt());
    };
    const onScroll = () => {
      // Mientras siga el scroll suave de un clic, se alarga la espera.
      const now = performance.now();
      if (lockUntil.current > now) lockUntil.current = Math.max(lockUntil.current, now + 180);
      if (!raf) raf = requestAnimationFrame(update);
    };
    // Si la persona toma el control, manda su scroll.
    const release = () => {
      lockUntil.current = 0;
    };
    const user = ["wheel", "touchstart", "keydown"] as const;
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    user.forEach((e) => window.addEventListener(e, release, { passive: true }));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      user.forEach((e) => window.removeEventListener(e, release));
    };
  }, [isHome]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      // Blanco cuando el video del hero llega a su final (fin del scroll del hero).
      const t = document.querySelector<HTMLElement>(".hero-track");
      const end = t ? t.offsetTop + t.offsetHeight - window.innerHeight : 0;
      setScrolled(window.scrollY >= end - 4);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return (
    <nav
      className={`nav${scrolled || menuOpen ? " is-solid" : ""}`}
      aria-label="Principal"
    >
      <div className="nav-left">
        <Link className="brand" to="/#main" aria-label="Rejuvena, inicio">
          <span className="brand-word" aria-hidden="true">
            Rejuvena
          </span>
        </Link>
        <ul
          className={menuOpen ? "open" : ""}
          onClick={() => setMenuOpen(false)}
        >
          {NAV.map(([id, label]) => (
            <li key={id}>
              <Link
                to={`/#${id}`}
                aria-current={active === id ? "page" : undefined}
                onClick={() => pick(id)}
              >
                {label}
              </Link>
            </li>
          ))}
          <li className="nav-cta-item">
            <a className="btn" href={bookingHref} target="_blank" rel="noopener noreferrer">
              Reservar cita
            </a>
          </li>
        </ul>
      </div>
      <a className="btn sm" href={bookingHref} target="_blank" rel="noopener noreferrer">
        Reservar cita
      </a>
      <button
        className="nav-toggle"
        aria-label="Menú"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <span />
        <span />
        <span />
      </button>
    </nav>
  );
};

export default Header;
