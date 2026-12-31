/**
 * BEATCAVE STUDIO — Sezione Fatture
 * File: src/SezioneFatture.tsx
 *
 * Vista mensile delle sessioni con riepilogo fatturato / incassato / da incassare,
 * pensata per riportare i dati a mano su Tic Zucchetti.
 * (I pacchetti ora hanno la loro sezione: SezionePacchetti.tsx)
 */

import { useState, useEffect } from "react";
import type { SessioneCompleta, Pacchetto } from "./types";
import { fetchSessioniMese, fetchPacchetti, dbToSessione, dbToPacchetto } from "./supabase";
import { C, Card, Pagina, Icona, Conta, MESI, formatDataBreve, TIPO_COLORI } from "./tema";

export default function SezioneFatture() {
  const now = new Date();
  const [anno, setAnno]           = useState(now.getFullYear());
  const [mese, setMese]           = useState(now.getMonth());
  const [sessioni, setSessioni]   = useState<SessioneCompleta[]>([]);
  const [pacchetti, setPacchetti] = useState<Pacchetto[]>([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    let attivo = true;
    (async () => {
      setLoading(true);
      try {
        const [righeS, righeP] = await Promise.all([fetchSessioniMese(anno, mese), fetchPacchetti()]);
        if (!attivo) return;
        setSessioni(righeS.map(dbToSessione));
        setPacchetti(righeP.map(dbToPacchetto));
      } catch { /* silenzioso */ } finally { if (attivo) setLoading(false); }
    })();
    return () => { attivo = false; };
  }, [anno, mese]);

  // Totali del mese
  const fatturabili = sessioni.filter(s => s.prezzo > 0);
  const fatturato   = fatturabili.reduce((a, s) => a + s.prezzo, 0);
  const incassato   = fatturabili.filter(s => s.pagato).reduce((a, s) => a + s.prezzo, 0);
  const daIncassare = fatturato - incassato;

  const mesePrecedente = () => { if (mese === 0) { setAnno(a => a - 1); setMese(11); } else setMese(m => m - 1); };
  const meseSuccessivo = () => { if (mese === 11) { setAnno(a => a + 1); setMese(0); } else setMese(m => m + 1); };

  const frecia = (verso: "back" | "chevron", onClick: () => void, etichetta: string) => (
    <button onClick={onClick} aria-label={etichetta} style={{ width: 40, height: 40, borderRadius: "50%", border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.08)", color: C.t1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Icona nome={verso} size={18} />
    </button>
  );

  return (
    <Pagina titolo="Fatture" sotto={`${MESI[mese]} ${anno}`}
      azione={<div style={{ display: "flex", gap: 8 }}>{frecia("back", mesePrecedente, "Mese precedente")}{frecia("chevron", meseSuccessivo, "Mese successivo")}</div>}>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        {[
          { val: fatturato,   lbl: "Fatturato",    col: C.orange },
          { val: incassato,   lbl: "Incassato",    col: C.green  },
          { val: daIncassare, lbl: "Da incassare", col: daIncassare > 0 ? C.amber : C.t2 },
        ].map(item => (
          <Card key={item.lbl} style={{ padding: "14px 10px", textAlign: "center" }}>
            <div className="ph" style={{ fontSize: 20, color: item.col }}>€<Conta a={item.val} /></div>
            <div style={{ fontSize: 11, color: C.t2, marginTop: 4 }}>{item.lbl}</div>
          </Card>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "32px 0", color: C.t2, fontSize: 14 }}>Caricamento…</div>
      ) : sessioni.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 28, color: C.t2 }}>Nessuna sessione in {MESI[mese]}</Card>
      ) : sessioni.map(s => {
        const pacchetto = pacchetti.find(p => p.id === s.pacchettoId);
        return (
          <Card key={s.id} style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 4, height: 40, borderRadius: 2, background: s.prezzo === 0 && !s.pacchettoId ? "rgba(255,255,255,0.2)" : (TIPO_COLORI[s.tipo] ?? C.orange), flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.cliente}</div>
              <div style={{ fontSize: 12, color: C.t2, marginTop: 2 }}>{formatDataBreve(s.data)} · {s.tipo}</div>
              {pacchetto && <div style={{ fontSize: 12, color: C.purple, marginTop: 2 }}>{pacchetto.nome}</div>}
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div className="ph" style={{ fontSize: 15, color: s.prezzo === 0 && !s.pacchettoId ? C.t3 : C.t1 }}>
                {s.pacchettoId ? "Inclusa" : s.prezzo === 0 ? "Gratis" : `€${s.prezzo}`}
              </div>
              {s.prezzo > 0 && !s.pacchettoId && (
                <div style={{ fontSize: 11, color: s.pagato ? C.green : C.amber, marginTop: 2 }}>{s.pagato ? "Pagato" : "Da incassare"}</div>
              )}
            </div>
          </Card>
        );
      })}
    </Pagina>
  );
}
