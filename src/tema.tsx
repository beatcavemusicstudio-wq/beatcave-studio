/**
 * BEATCAVE STUDIO — Tema grafico condiviso (gestionale)
 * File: src/tema.tsx
 *
 * Qui vive TUTTO lo stile: colori, ombre, font Phonk, animazioni e i piccoli
 * "mattoncini" riusati in tutte le schermate (Card, Foglio, Bottone, Pagina...).
 * Per cambiare l'aspetto dell'app basta toccare questo file.
 */

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { ReactNode, ReactElement, CSSProperties } from "react";

// ─────────────────────────────────────────────────────────
// COLORI
// ─────────────────────────────────────────────────────────
export const C = {
  orange:      "#E3C29C",                       // sabbia (colore principale)
  orangeMid:   "#B58763",                       // bronzo
  orangeLight: "rgba(227,194,156,0.16)",
  grad:        "linear-gradient(135deg,#E3C29C,#B58763)",
  onAccent:    "#1A140F",                       // testo sopra al gradiente
  dark:        "#0D0B0A",
  bg:          "#0D0B0A",
  card:        "rgba(255,255,255,0.06)",
  surface:     "rgba(255,255,255,0.05)",
  border:      "rgba(255,255,255,0.10)",
  t1:          "#F3EEE7",
  t2:          "rgba(243,238,231,0.6)",
  t3:          "rgba(243,238,231,0.4)",
  green:       "#A8D0AE",
  greenLight:  "rgba(168,208,174,0.16)",
  greenDark:   "#A8D0AE",
  red:         "#EBA194",
  redLight:    "rgba(235,161,148,0.16)",
  amber:       "#E8C48C",
  amberLight:  "rgba(232,196,140,0.16)",
  amberDark:   "#E8C48C",
  purple:      "#C3B1E1",
  purpleLight: "rgba(195,177,225,0.16)",
} as const;

/** Colore di ogni tipo di sessione (tenui, non fosforescenti) */
export const TIPO_COLORI: Record<string, string> = {
  Registrazione: "#E3C29C",
  Mixing:        "#A8D0AE",
  Produzione:    "#D9A394",
  Mastering:     "#9FB3C8",
};

// ─────────────────────────────────────────────────────────
// VETRO + OMBRE (la "profondità")
// ─────────────────────────────────────────────────────────
export const VETRO       = "linear-gradient(145deg,rgba(255,255,255,0.10),rgba(255,255,255,0.035))";
export const HERO_BG     = "linear-gradient(145deg,rgba(227,194,156,0.28),rgba(181,135,99,0.06))";
export const SOMBRA_CARD = "0 10px 30px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.10)";
export const SOMBRA_HERO = "0 14px 40px rgba(0,0,0,0.55), 0 0 40px rgba(227,194,156,0.10), inset 0 1px 0 rgba(255,255,255,0.18)";
export const SOMBRA_BTN  = "0 6px 16px rgba(181,135,99,0.35), inset 0 1px 0 rgba(255,255,255,0.35)";
export const SOMBRA_BAR  = "0 14px 34px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)";

// ─────────────────────────────────────────────────────────
// CSS GLOBALE: font Phonk (solo lettere e numeri), animazioni, layout
// Le lettere accentate e i simboli usano il carattere di riserva.
// ─────────────────────────────────────────────────────────
export const TEMA_CSS = `
html,body{margin:0;background:#0D0B0A;color:#F3EEE7;color-scheme:dark;-webkit-tap-highlight-color:transparent;font-family:'SF Pro Text',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
input,textarea,select{background:rgba(255,255,255,.06);color:#F3EEE7;font-family:inherit}
input::placeholder,textarea::placeholder{color:rgba(243,238,231,.4)}
select option{background:#1f1914;color:#F3EEE7}
button{font-family:inherit}
@font-face{font-family:'PhonkOK';src:url('/Phonk.otf') format('opentype');font-weight:100 900;font-display:swap;unicode-range:U+0020,U+0030-0039,U+0041-005A,U+0061-007A}
.ph{font-family:'PhonkOK',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;font-weight:800;text-transform:uppercase}
@keyframes saleSu{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes entra{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
@keyframes foglioSu{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.stag>*{animation:saleSu .55s cubic-bezier(.2,.8,.2,1) both}
.stag>*:nth-child(2){animation-delay:.06s}.stag>*:nth-child(3){animation-delay:.12s}
.stag>*:nth-child(4){animation-delay:.18s}.stag>*:nth-child(5){animation-delay:.24s}
.stag>*:nth-child(n+6){animation-delay:.3s}
.tit{animation:entra .45s cubic-bezier(.2,.8,.2,1) both}
.foglio{animation:foglioSu .35s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.stag>*,.tit,.foglio{animation:none!important}}

.bc-app{display:flex;width:100%;min-height:100dvh;position:relative}
.bc-sidebar{display:none}
.bc-main{flex:1;min-width:0;display:flex;flex-direction:column;position:relative;z-index:1}
.bc-tabbar{display:flex}
.bc-mobile-header{display:block}
.bc-pagina{width:100%;max-width:760px;margin:0 auto}
@media (min-width:768px){
  .bc-sidebar{display:flex;flex-direction:column;width:236px;position:fixed;top:0;left:0;height:100vh;z-index:10;padding:20px 12px;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02));border-right:1px solid rgba(255,255,255,.08);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
  .bc-main{margin-left:236px}
  .bc-tabbar,.bc-mobile-header{display:none!important}
  .bc-pagina{padding-top:28px}
  .bc-fab{bottom:28px!important}
}
`;

// ─────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────

/** Toglie gli accenti (il Phonk demo non li disegna): "Giovedì" → "Giovedi" */
export const noAcc = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const oggiISO = () => new Date().toISOString().split("T")[0];
export const MESI       = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
export const MESI_BREVI = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];

export function formatDataBreve(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  const gg = d.toLocaleDateString("it-IT", { weekday: "short" });
  return `${gg.charAt(0).toUpperCase() + gg.slice(1)} ${d.getDate()} ${MESI_BREVI[d.getMonth()]}`;
}

/** Numero che "conta" da 0 al valore (animazione) */
export function Conta({ a, ms = 900 }: { a: number; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(a); return; }
    let raf = 0; let t0 = 0;
    const passo = (t: number) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / ms);
      setN(Math.round(a * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [a, ms]);
  return <>{n}</>;
}

// ─────────────────────────────────────────────────────────
// ICONE
// ─────────────────────────────────────────────────────────
const ICONE: Record<string, ReactElement> = {
  home:          <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>,
  calendario:    <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
  richieste:     <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>,
  pacchetti:     <><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></>,
  altro:         <><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></>,
  clienti:       <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 5.5"/></>,
  fatture:       <><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></>,
  disponibilita: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  storage:       <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5 3.75 3.75 0 0 1 17.25 18z"/>,
  instagram:     <><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"/></>,
  plus:          <path d="M12 5v14M5 12h14"/>,
  back:          <path d="M15 6l-6 6 6 6"/>,
  chevron:       <path d="M9 6l6 6-6 6"/>,
  check:         <path d="M5 12l5 5 9-10"/>,
  x:             <path d="M6 6l12 12M18 6L6 18"/>,
  refresh:       <path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5"/>,
  edit:          <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>,
  trash:         <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>,
};

export function Icona({ nome, size = 22 }: { nome: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONE[nome]}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────
// MATTONCINI
// ─────────────────────────────────────────────────────────

/** Il tuo logo, in bianco */
export function Logo({ altezza = 26 }: { altezza?: number }) {
  return <img src="/logo.png" alt="Beatcave Studio" style={{ height: altezza, width: "auto", filter: "brightness(0) invert(1)", display: "block" }} />;
}

/** Sfondo con aloni caldi (fisso dietro a tutto) */
export function Sfondo() {
  return (
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: "radial-gradient(520px 420px at 85% -5%, rgba(227,194,156,0.20), transparent 70%), radial-gradient(480px 420px at -10% 105%, rgba(181,135,99,0.14), transparent 70%), #0D0B0A" }} />
  );
}

/** Etichetta maiuscola piccola sopra ai campi / sezioni */
export function Etichetta({ children, colore }: { children: ReactNode; colore?: string }) {
  return <div className="ph" style={{ fontSize: 10, color: colore ?? C.t2, letterSpacing: "1.4px", marginBottom: 8 }}>{typeof children === "string" ? noAcc(children) : children}</div>;
}

/** Card in vetro con ombra */
export function Card({ children, style, onClick, hero }: { children: ReactNode; style?: CSSProperties; onClick?: () => void; hero?: boolean }) {
  return (
    <div onClick={onClick}
      style={{
        background: hero ? HERO_BG : VETRO,
        border: `1px solid ${hero ? "rgba(227,194,156,0.32)" : C.border}`,
        borderRadius: hero ? 24 : 20, padding: 16,
        boxShadow: hero ? SOMBRA_HERO : SOMBRA_CARD,
        cursor: onClick ? "pointer" : undefined,
        ...style,
      }}>
      {children}
    </div>
  );
}

/** Bottone: "grad" (sabbia), "vetro" (neutro), "rosso" (rifiuta / elimina) */
export function Btn({ children, onClick, variante = "grad", style, disabled, piccolo }: {
  children: ReactNode; onClick?: () => void; variante?: "grad" | "vetro" | "rosso"; style?: CSSProperties; disabled?: boolean; piccolo?: boolean;
}) {
  const base: CSSProperties = piccolo ? { height: 36, padding: "0 12px", borderRadius: 12, fontSize: 11 } : { height: 48, padding: "0 20px", borderRadius: 16, fontSize: 13 };
  const per: Record<string, CSSProperties> = {
    grad:  { border: "none", background: C.grad, color: C.onAccent, boxShadow: SOMBRA_BTN },
    vetro: { border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.08)", color: C.t1 },
    rosso: { border: "none", background: C.redLight, color: C.red },
  };
  return (
    <button className="ph" onClick={onClick} disabled={disabled}
      style={{ ...base, ...per[variante], letterSpacing: 0.8, whiteSpace: "nowrap", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.5 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, ...style }}>
      {children}
    </button>
  );
}

/** Piccola etichetta colorata (stato) */
export function Pillola({ children, colore, sfondo }: { children: ReactNode; colore: string; sfondo: string }) {
  return <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 999, background: sfondo, color: colore, whiteSpace: "nowrap" }}>{children}</span>;
}

/** Stile comune di campi di testo / select */
export const campo: CSSProperties = {
  width: "100%", padding: "12px 14px", borderRadius: 14, border: `1px solid ${C.border}`,
  background: "rgba(255,255,255,0.06)", color: C.t1, fontSize: 15, outline: "none", boxSizing: "border-box", fontFamily: "inherit",
};

export function ErroreCampo({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <div style={{ fontSize: 12, color: C.red, marginTop: 4 }}>{msg}</div>;
}

/** Foglio che sale dal basso (finestre di dialogo) */
export function Foglio({ titolo, sotto, onClose, children }: { titolo: string; sotto?: string; onClose: () => void; children: ReactNode }) {
  return createPortal(
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={e => e.stopPropagation()} className="foglio"
        style={{ width: "100%", maxWidth: 480, maxHeight: "88vh", overflowY: "auto", background: "linear-gradient(180deg,#2a231e,#1a1511)", borderRadius: "30px 30px 0 0", padding: "14px 20px calc(env(safe-area-inset-bottom, 0px) + 26px)", boxShadow: "0 -16px 40px rgba(0,0,0,0.7)", borderTop: "1px solid rgba(255,255,255,0.12)" }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.25)", margin: "0 auto 14px" }} />
        <div className="ph" style={{ fontSize: 20, lineHeight: 1.1 }}>{noAcc(titolo)}</div>
        {sotto && <div style={{ fontSize: 14, color: C.t2, margin: "4px 0 0" }}>{sotto}</div>}
        <div style={{ marginTop: 16 }}>{children}</div>
      </div>
    </div>,
    document.body
  );
}

/** Messaggio a comparsa */
export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return createPortal(
    <div role="status" style={{ position: "fixed", top: "calc(env(safe-area-inset-top, 0px) + 16px)", left: "50%", transform: "translateX(-50%)", background: "linear-gradient(135deg,#BFE0C4,#8FBF98)", color: "#12200F", borderRadius: 16, padding: "12px 20px", fontSize: 14, fontWeight: 600, zIndex: 400, whiteSpace: "nowrap", boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>
      {msg}
    </div>,
    document.body
  );
}

/** Impaginazione standard delle schermate: logo (solo telefono), titolo grande in Phonk, contenuto a cascata */
export function Pagina({ titolo, sotto, azione, children }: { titolo: string; sotto?: string; azione?: ReactNode; children: ReactNode }) {
  return (
    <div className="bc-pagina" style={{ padding: "0 18px calc(env(safe-area-inset-bottom, 0px) + 140px)" }}>
      <div className="bc-mobile-header" style={{ padding: "calc(env(safe-area-inset-top, 0px) + 16px) 0 2px" }}><Logo /></div>
      <div className="tit" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, padding: "14px 0" }}>
        <div style={{ minWidth: 0 }}>
          <h1 className="ph" style={{ margin: 0, color: C.t1, fontSize: "clamp(24px, 8.4vw, 34px)", lineHeight: 1.05, letterSpacing: 0.4 }}>{noAcc(titolo)}</h1>
          {sotto && <div style={{ fontSize: 14, color: C.t2, marginTop: 4 }}>{sotto}</div>}
        </div>
        {azione}
      </div>
      <div className="stag" style={{ display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
    </div>
  );
}
