import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import Header from "./Header";
import FloatingCta from "./FloatingCta";

// Posición de scroll de cada entrada del historial, para volver al mismo punto con "atrás".
const STORE = "rejuvena:scroll";
const positions: Record<string, number> = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? "{}");
  } catch {
    return {};
  }
})();

// Layout persistente: el Header vive aquí, fuera de <Outlet />, por lo que no se
// desmonta ni reinicia al cambiar de ruta. Sólo cambia el contenido de la página.
export default function Layout() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const current = useRef(key);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    history.scrollRestoration = "manual";
    const onScroll = () => {
      positions[current.current] = window.scrollY;
    };
    const persist = () => {
      try {
        sessionStorage.setItem(STORE, JSON.stringify(positions));
      } catch {
        /* sin almacenamiento: solo se pierde la posición al recargar */
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", persist);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", persist);
    };
  }, []);

  // Antes de pintar: "atrás" y "adelante" vuelven al punto guardado, y al cambiar de página
  // se salta sin animación. El scroll suave queda solo para anclas de la misma página.
  useLayoutEffect(() => {
    current.current = key;
    const samePage = lastPath.current === pathname;
    lastPath.current = pathname;
    const saved = positions[key];
    const behavior: ScrollBehavior = samePage ? "auto" : "instant";
    if (type === "POP" && saved !== undefined) {
      window.scrollTo({ top: saved, left: 0, behavior });
      // Con #ancla en la URL el navegador salta a ella justo después: se vuelve a fijar.
      const frame = requestAnimationFrame(() =>
        window.scrollTo({ top: saved, left: 0, behavior: "instant" }),
      );
      return () => cancelAnimationFrame(frame);
    } else if (hash) {
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView({ behavior });
    } else if (type !== "POP" || samePage) {
      window.scrollTo({ top: 0, left: 0, behavior });
    }
  }, [pathname, hash, key, type]);

  return (
    <>
      <Header />
      <Outlet />
      <FloatingCta />
    </>
  );
}
