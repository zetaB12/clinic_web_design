import { useEffect, useRef } from "react";

// Verificación anti-bots de Cloudflare. El script se carga solo en este paso.
declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, options: Record<string, unknown>): string;
      remove(id: string): void;
    };
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export default function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id: string | undefined;
    const render = () => {
      if (!box.current || !window.turnstile || id !== undefined) return;
      id = window.turnstile.render(box.current, {
        sitekey: siteKey,
        language: "es",
        theme: "light",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    if (window.turnstile) render();
    else script.addEventListener("load", render);
    return () => {
      script.removeEventListener("load", render);
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken]);

  return <div ref={box} className="st-turnstile" />;
}
