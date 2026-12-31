/**
 * BEATCAVE STUDIO — Sezione Richieste
 * File: src/SezioneRichieste.tsx
 *
 * Le richieste di prenotazione che arrivano dal portale clienti.
 * NOVITÀ: quando accetti una richiesta si apre un foglio dove scegli se
 *  - tenerla come sessione singola,
 *  - aggiungerla a un pacchetto già aperto del cliente (viene proposto quello attivo),
 *  - creare al volo un nuovo pacchetto.
 * Accettando viene creata anche la sessione nel calendario (se non c'è già).
 */

import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import type { Pacchetto } from "./types";
import { fetchPacchetti, inserisciPacchetto, inserisciSessione, collegaSessioneAPacchetto, dbToPacchetto } from "./supabase";
import { req, notificaCliente } from "./beatcaveApi";
import { C, Card, Btn, Pagina, Foglio, Etichetta, Pillola, Icona, Toast, ErroreCampo, campo, noAcc, MESI_BREVI, SOMBRA_BTN } from "./tema";

interface Richiesta {
  id: number; cliente_nome: string; cliente_email: string; cliente_id: string;
  data: string; ora_inizio: string; ora_fine: string; tipo: string; note: string; stato: string; creato_il: string;
}

function formatData(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  const gg = d.toLocaleDateString("it-IT", { weekday: "short" });
  return `${gg.charAt(0).toUpperCase() + gg.slice(1)} ${d.getDate()} ${MESI_BREVI[d.getMonth()]}`;
}
const iniziali = (nome: string) => nome.split(" ").filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join("");

// ─────────────────────────────────────────────────────────
// FOGLIO "ACCETTA SESSIONE"
// ─────────────────────────────────────────────────────────

type Scelta = "singola" | "pacchetto" | "nuovo";
interface PacchettoAperto { p: Pacchetto; usate: number }

interface EsitoAccetta { scelta: Scelta; pacchettoId: number | null; prezzo: number; nuovo?: { nome: string; numSessioni: number; prezzoTotale: number; pagato: boolean } }

function FoglioAccetta({ r, aperti, caricamento, onConferma, onClose, occupato }: {
  r: Richiesta; aperti: PacchettoAperto[]; caricamento: boolean; occupato: boolean;
  onConferma: (e: EsitoAccetta) => void; onClose: () => void;
}) {
  const [scelta, setScelta]       = useState<Scelta>("singola");
  const [pacId, setPacId]         = useState<number | null>(null);
  const [prezzoSing, setPrezzoSing] = useState("");
  const [nomeNuovo, setNomeNuovo] = useState("");
  const [numNuovo, setNumNuovo]   = useState(4);
  const [prezzoNuovo, setPrezzoNuovo] = useState("");
  const [pagatoNuovo, setPagatoNuovo] = useState(false);
  const [errori, setErrori]       = useState<Record<string, string>>({});

  // Appena arrivano i pacchetti del cliente, propongo quello attivo
  useEffect(() => {
    if (aperti.length > 0) { setScelta("pacchetto"); setPacId(aperti[0].p.id); }
  }, [aperti]);

  const conferma = () => {
    if (scelta === "singola") {
      onConferma({ scelta, pacchettoId: null, prezzo: Number(prezzoSing) || 0 });
    } else if (scelta === "pacchetto") {
      if (!pacId) return;
      onConferma({ scelta, pacchettoId: pacId, prezzo: 0 });
    } else {
      const e: Record<string, string> = {};
      const nome = nomeNuovo.trim() || `Pacchetto ${numNuovo} sessioni`;
      if (!prezzoNuovo || isNaN(Number(prezzoNuovo))) e.prezzo = "Inserisci il prezzo del pacchetto";
      setErrori(e);
      if (Object.keys(e).length > 0) return;
      onConferma({ scelta, pacchettoId: null, prezzo: 0, nuovo: { nome, numSessioni: numNuovo, prezzoTotale: Number(prezzoNuovo), pagato: pagatoNuovo } });
    }
  };

  const opzione = (id: Scelta, titolo: string, sotto: string, extra?: ReactNode, destra?: ReactNode) => (
    <div onClick={() => setScelta(id)} role="radio" aria-checked={scelta === id} tabIndex={0}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setScelta(id); }}
      style={{ borderRadius: 16, padding: "13px 14px", marginBottom: 9, cursor: "pointer", border: `1px solid ${scelta === id ? "rgba(227,194,156,0.5)" : C.border}`, background: scelta === id ? "rgba(227,194,156,0.14)" : "rgba(255,255,255,0.04)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${scelta === id ? C.orange : "rgba(243,238,231,0.4)"}`, background: scelta === id ? "radial-gradient(#E3C29C 45%, transparent 50%)" : "transparent" }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16 }}>{titolo}</div>
          <div style={{ fontSize: 13, color: C.t2 }}>{sotto}</div>
        </div>
        {destra}
      </div>
      {scelta === id && extra && <div style={{ marginTop: 12 }} onClick={e => e.stopPropagation()}>{extra}</div>}
    </div>
  );

  const scelto = aperti.find(a => a.p.id === pacId);

  return (
    <Foglio titolo="Accetta sessione" sotto={`${r.cliente_nome} · ${formatData(r.data)} · ${r.ora_inizio} – ${r.ora_fine}`} onClose={onClose}>
      {caricamento ? (
        <div style={{ textAlign: "center", padding: "20px 0", fontSize: 14, color: C.t2 }}>Controllo i pacchetti del cliente…</div>
      ) : (
        <>
          {opzione("singola", "Sessione singola", "Nessun pacchetto",
            <div>
              <Etichetta>Prezzo sessione (opzionale)</Etichetta>
              <div style={{ ...campo, display: "flex", alignItems: "center", gap: 6, padding: "6px 14px" }}>
                <span style={{ fontSize: 16, color: C.t3 }}>€</span>
                <input type="number" min={0} placeholder="0" value={prezzoSing} onChange={e => setPrezzoSing(e.target.value)}
                  style={{ border: "none", outline: "none", fontSize: 18, fontWeight: 700, color: C.t1, width: "100%", background: "transparent" }} />
              </div>
            </div>)}

          {aperti.length > 0 && opzione("pacchetto", "Aggiungi a un pacchetto",
            scelto ? `${scelto.p.nome} · sarà la ${scelto.usate + 1}ª` : "Scegli il pacchetto",
            aperti.length > 1 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {aperti.map(a => (
                  <button key={a.p.id} onClick={() => setPacId(a.p.id)}
                    style={{ textAlign: "left", padding: "10px 12px", borderRadius: 12, cursor: "pointer", color: C.t1, fontSize: 14, border: `1px solid ${pacId === a.p.id ? "rgba(227,194,156,0.5)" : C.border}`, background: pacId === a.p.id ? C.orangeLight : "rgba(255,255,255,0.04)", display: "flex", justifyContent: "space-between" }}>
                    <span>{a.p.nome}</span><span className="ph" style={{ color: C.orange, fontSize: 12 }}>{a.usate}/{a.p.numSessioni}</span>
                  </button>
                ))}
              </div>
            ) : undefined,
            scelto ? <span className="ph" style={{ fontSize: 15, color: C.orange }}>{scelto.usate}/{scelto.p.numSessioni}</span> : undefined)}

          {opzione("nuovo", "Crea un nuovo pacchetto", "Con questa come prima sessione",
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <Etichetta>Nome</Etichetta>
                <input type="text" placeholder={`Pacchetto ${numNuovo} sessioni`} value={nomeNuovo} onChange={e => setNomeNuovo(e.target.value)} style={campo} />
              </div>
              <div>
                <Etichetta>Sessioni totali</Etichetta>
                <div style={{ display: "flex", gap: 6 }}>
                  {[2, 3, 4, 5, 6, 8, 10].map(n => (
                    <button key={n} className="ph" onClick={() => setNumNuovo(n)}
                      style={{ flex: 1, height: 40, borderRadius: 12, cursor: "pointer", fontSize: 13, border: `1px solid ${numNuovo === n ? "rgba(227,194,156,0.5)" : C.border}`, background: numNuovo === n ? C.orangeLight : "rgba(255,255,255,0.05)", color: numNuovo === n ? C.orange : C.t2 }}>{n}</button>
                  ))}
                </div>
              </div>
              <div>
                <Etichetta>Prezzo e pagamento</Etichetta>
                <div style={{ display: "flex", gap: 8 }}>
                  <div style={{ ...campo, flex: 1, display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderColor: errori.prezzo ? C.red : C.border }}>
                    <span style={{ fontSize: 16, color: C.t3 }}>€</span>
                    <input type="number" min={0} placeholder="0" value={prezzoNuovo} onChange={e => setPrezzoNuovo(e.target.value)}
                      style={{ border: "none", outline: "none", fontSize: 18, fontWeight: 700, color: C.t1, width: "100%", background: "transparent" }} />
                  </div>
                  <div style={{ display: "flex", borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden", flexShrink: 0 }}>
                    <button onClick={() => setPagatoNuovo(false)} style={{ padding: "0 11px", fontSize: 12, border: "none", cursor: "pointer", background: !pagatoNuovo ? C.amberLight : "transparent", color: !pagatoNuovo ? C.amber : C.t3 }}>Da saldare</button>
                    <button onClick={() => setPagatoNuovo(true)} style={{ padding: "0 11px", fontSize: 12, border: "none", borderLeft: `1px solid ${C.border}`, cursor: "pointer", background: pagatoNuovo ? C.greenLight : "transparent", color: pagatoNuovo ? C.green : C.t3 }}>Pagato</button>
                  </div>
                </div>
                <ErroreCampo msg={errori.prezzo} />
              </div>
            </div>)}

          <Btn onClick={conferma} disabled={occupato} style={{ width: "100%", marginTop: 8, height: 52 }}>
            {occupato ? "Un attimo…" : `Conferma e avvisa ${r.cliente_nome.split(" ")[0]}`}
          </Btn>
        </>
      )}
    </Foglio>
  );
}

// ─────────────────────────────────────────────────────────
// SEZIONE PRINCIPALE
// ─────────────────────────────────────────────────────────

export default function SezioneRichieste({ onCambio }: { onCambio?: () => void }) {
  const [richieste, setRichieste]   = useState<Richiesta[]>([]);
  const [loading, setLoading]       = useState(true);
  const [filtro, setFiltro]         = useState<"in_attesa" | "tutte">("in_attesa");
  const [toast, setToast]           = useState<string | null>(null);
  const [elaborando, setElaborando] = useState<number | null>(null);

  const [daAccettare, setDaAccettare] = useState<Richiesta | null>(null);
  const [aperti, setAperti]           = useState<PacchettoAperto[]>([]);
  const [caricaPac, setCaricaPac]     = useState(false);

  const carica = async () => {
    setLoading(true);
    try { setRichieste((await req("/richieste?order=creato_il.desc")) ?? []); }
    catch { /* silenzioso */ } finally { setLoading(false); }
  };
  useEffect(() => { carica(); }, []);

  const mostraToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2800); };

  // Apre il foglio e cerca i pacchetti ancora aperti di quel cliente
  const apriAccetta = async (r: Richiesta) => {
    setDaAccettare(r); setAperti([]); setCaricaPac(true);
    try {
      const [righeP, righeS] = await Promise.all([
        fetchPacchetti(),
        req("/sessioni?pacchetto_id=not.is.null&select=pacchetto_id"),
      ]);
      const conteggio: Record<number, number> = {};
      for (const s of (righeS ?? []) as { pacchetto_id: number }[]) conteggio[s.pacchetto_id] = (conteggio[s.pacchetto_id] ?? 0) + 1;
      const lista: PacchettoAperto[] = righeP.map(dbToPacchetto)
        .filter((p: Pacchetto) => p.clienteEmail.toLowerCase() === r.cliente_email.toLowerCase())
        .map((p: Pacchetto) => ({ p, usate: conteggio[p.id] ?? 0 }))
        .filter((a: PacchettoAperto) => a.usate < a.p.numSessioni);
      setAperti(lista);
    } catch { /* se fallisce resta la sessione singola */ }
    finally { setCaricaPac(false); }
  };

  const handleConferma = async (r: Richiesta, e: EsitoAccetta) => {
    setElaborando(r.id);
    try {
      // 1) eventuale nuovo pacchetto
      let pacchettoId = e.pacchettoId;
      let nomePacchetto = "";
      if (e.scelta === "nuovo" && e.nuovo) {
        const row = await inserisciPacchetto({
          cliente_nome: r.cliente_nome, cliente_email: r.cliente_email, nome: e.nuovo.nome,
          num_sessioni: e.nuovo.numSessioni, prezzo_totale: e.nuovo.prezzoTotale, pagato: e.nuovo.pagato, note: "",
        });
        pacchettoId = dbToPacchetto(row).id;
        nomePacchetto = e.nuovo.nome;
      } else if (e.scelta === "pacchetto") {
        nomePacchetto = aperti.find(a => a.p.id === pacchettoId)?.p.nome ?? "";
      }

      // 2) la richiesta diventa "confermata"
      await req(`/richieste?id=eq.${r.id}`, { method: "PATCH", body: JSON.stringify({ stato: "confermata" }) });

      // 3) la sessione entra nel calendario (se non esiste già) e, se serve, nel pacchetto
      const esistenti = await req(`/sessioni?cliente_email=eq.${encodeURIComponent(r.cliente_email)}&data=eq.${r.data}&ora_inizio=eq.${encodeURIComponent(r.ora_inizio)}&select=id`);
      if (Array.isArray(esistenti) && esistenti.length > 0) {
        if (pacchettoId) await collegaSessioneAPacchetto(esistenti[0].id, pacchettoId);
      } else {
        await inserisciSessione({
          cliente_nome: r.cliente_nome, cliente_email: r.cliente_email,
          data: r.data, ora_inizio: r.ora_inizio, ora_fine: r.ora_fine,
          tipo: r.tipo, stato: "confermata", prezzo: e.prezzo, pagato: false,
          note: r.note ?? "", pacchetto_id: pacchettoId,
        } as Parameters<typeof inserisciSessione>[0]);
      }

      // 4) avviso al cliente
      if (r.cliente_id) {
        await notificaCliente(r.cliente_id, "Sessione confermata!",
          `La tua sessione di ${r.tipo} del ${formatData(r.data)} alle ${r.ora_inizio} è confermata${nomePacchetto ? ` (${nomePacchetto})` : ""}.`);
      }

      setRichieste(prev => prev.map(x => x.id === r.id ? { ...x, stato: "confermata" } : x));
      setDaAccettare(null);
      mostraToast(`Sessione confermata per ${r.cliente_nome}`);
      onCambio?.();
    } catch { alert("Errore nella conferma. Riprova."); } finally { setElaborando(null); }
  };

  const handleRifiuta = async (r: Richiesta) => {
    if (!confirm(`Rifiutare la richiesta di ${r.cliente_nome}?`)) return;
    setElaborando(r.id);
    try {
      await req(`/richieste?id=eq.${r.id}`, { method: "PATCH", body: JSON.stringify({ stato: "rifiutata" }) });
      setRichieste(prev => prev.map(x => x.id === r.id ? { ...x, stato: "rifiutata" } : x));
      mostraToast(`Richiesta di ${r.cliente_nome} rifiutata`);
      if (r.cliente_id) {
        await notificaCliente(r.cliente_id, "Richiesta non disponibile",
          `La tua richiesta per il ${formatData(r.data)} alle ${r.ora_inizio} non è disponibile. Prenota un altro slot!`);
      }
      onCambio?.();
    } catch { alert("Errore nel rifiuto."); } finally { setElaborando(null); }
  };

  const filtrate  = filtro === "in_attesa" ? richieste.filter(r => r.stato === "in_attesa") : richieste;
  const numAttesa = richieste.filter(r => r.stato === "in_attesa").length;

  const chip = (id: "in_attesa" | "tutte", label: string) => (
    <button key={id} onClick={() => setFiltro(id)}
      style={{ fontSize: 13, padding: "8px 14px", borderRadius: 18, cursor: "pointer", border: `1px solid ${filtro === id ? "rgba(227,194,156,0.35)" : "transparent"}`, background: filtro === id ? "rgba(227,194,156,0.2)" : "rgba(255,255,255,0.07)", color: filtro === id ? C.orange : "rgba(243,238,231,0.7)" }}>
      {label}
    </button>
  );

  return (
    <>
      <Toast msg={toast} />
      {daAccettare && (
        <FoglioAccetta r={daAccettare} aperti={aperti} caricamento={caricaPac} occupato={elaborando === daAccettare.id}
          onConferma={e => handleConferma(daAccettare, e)} onClose={() => setDaAccettare(null)} />
      )}

      <Pagina titolo="Richieste" sotto="Prenotazioni dai clienti"
        azione={
          <button onClick={carica} aria-label="Aggiorna" style={{ width: 40, height: 40, borderRadius: "50%", border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.08)", color: C.t1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icona nome="refresh" size={18} />
          </button>}>

        <div style={{ display: "flex", gap: 8 }}>
          {chip("in_attesa", numAttesa > 0 ? `In attesa ${numAttesa}` : "In attesa")}
          {chip("tutte", "Tutte")}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "32px 0", fontSize: 14, color: C.t2 }}>Caricamento…</div>
        ) : filtrate.length === 0 ? (
          <Card style={{ textAlign: "center", padding: 28, color: C.t2 }}>{filtro === "in_attesa" ? "Nessuna richiesta in attesa" : "Nessuna richiesta"}</Card>
        ) : filtrate.map(r => (
          <Card key={r.id} hero={r.stato === "in_attesa"}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                <div className="ph" style={{ width: 42, height: 42, borderRadius: "50%", background: C.grad, color: C.onAccent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0, boxShadow: SOMBRA_BTN }}>{noAcc(iniziali(r.cliente_nome))}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>{r.cliente_nome}</div>
                  <div style={{ fontSize: 12, color: C.t2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.cliente_email}</div>
                </div>
              </div>
              <Pillola colore={r.stato === "confermata" ? C.green : r.stato === "rifiutata" ? C.red : C.amber} sfondo={r.stato === "confermata" ? C.greenLight : r.stato === "rifiutata" ? C.redLight : C.amberLight}>
                {r.stato === "confermata" ? "Confermata" : r.stato === "rifiutata" ? "Rifiutata" : "In attesa"}
              </Pillola>
            </div>

            <div style={{ background: "rgba(0,0,0,0.28)", borderRadius: 14, padding: "12px 14px", marginTop: 12 }}>
              {([["Data", formatData(r.data)], ["Orario", `${r.ora_inizio} – ${r.ora_fine}`], ["Tipo", r.tipo]] as [string, string][]).map(([k, v], i) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: i < 2 ? 6 : 0 }}>
                  <span style={{ fontSize: 13, color: C.t2 }}>{k}</span><span style={{ fontSize: 14 }}>{v}</span>
                </div>
              ))}
              {r.note && <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: 13, color: C.t2 }}>Note: <span style={{ color: C.t1 }}>{r.note}</span></div>}
            </div>

            {r.stato === "in_attesa" && (
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <Btn variante="rosso" onClick={() => handleRifiuta(r)} disabled={elaborando === r.id} style={{ flex: 1 }}>Rifiuta</Btn>
                <Btn onClick={() => apriAccetta(r)} disabled={elaborando === r.id} style={{ flex: 2 }}>Accetta</Btn>
              </div>
            )}
          </Card>
        ))}
      </Pagina>
    </>
  );
}
