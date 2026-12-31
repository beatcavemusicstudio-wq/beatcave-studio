/**
 * BEATCAVE STUDIO — Sezione Pacchetti
 * File: src/SezionePacchetti.tsx
 *
 * Prima i pacchetti stavano dentro "Fatture": ora hanno una voce tutta loro.
 *  - Elenco con filtri: Attivi / Da saldare / Completati
 *  - Crea, modifica ed elimina un pacchetto
 *  - Collega / scollega le sessioni di un cliente al pacchetto
 */

import { useState, useEffect } from "react";
import type { SessioneCompleta, Cliente, Pacchetto } from "./types";
import {
  fetchPacchetti, inserisciPacchetto, aggiornaPacchetto, eliminaPacchetto,
  collegaSessioneAPacchetto, dbToSessione, dbToPacchetto,
} from "./supabase";
import { req } from "./beatcaveApi";
import {
  C, Card, Btn, Pagina, Foglio, Etichetta, Pillola, Icona, Toast, Conta, ErroreCampo,
  campo, formatDataBreve, SOMBRA_BTN,
} from "./tema";

// ─────────────────────────────────────────────────────────
// FOGLIO: nuovo / modifica pacchetto
// ─────────────────────────────────────────────────────────

interface DatiPacchetto { clienteNome: string; clienteEmail: string; nome: string; numSessioni: number; prezzoTotale: number; pagato: boolean; note: string }

function FoglioPacchetto({ pacchetto, clienti, onSalva, onClose }: {
  pacchetto?: Pacchetto; clienti: Cliente[]; onSalva: (d: DatiPacchetto) => void; onClose: () => void;
}) {
  const [clienteId, setClienteId]     = useState<number | null>(pacchetto ? clienti.find(c => c.email === pacchetto.clienteEmail)?.id ?? null : null);
  const [nome, setNome]               = useState(pacchetto?.nome ?? "");
  const [numSessioni, setNumSessioni] = useState(pacchetto?.numSessioni ?? 4);
  const [prezzo, setPrezzo]           = useState(pacchetto ? String(pacchetto.prezzoTotale) : "");
  const [pagato, setPagato]           = useState(pacchetto?.pagato ?? false);
  const [note, setNote]               = useState(pacchetto?.note ?? "");
  const [errori, setErrori]           = useState<Record<string, string>>({});

  const cliente = clienti.find(c => c.id === clienteId);

  const salva = () => {
    const e: Record<string, string> = {};
    if (!cliente)                         e.cliente = "Seleziona un cliente";
    if (!nome.trim())                     e.nome    = "Dai un nome al pacchetto";
    if (!prezzo || isNaN(Number(prezzo))) e.prezzo  = "Inserisci un importo valido";
    setErrori(e);
    if (Object.keys(e).length > 0 || !cliente) return;
    onSalva({ clienteNome: cliente.nome, clienteEmail: cliente.email, nome: nome.trim(), numSessioni, prezzoTotale: Number(prezzo), pagato, note });
  };

  return (
    <Foglio titolo={pacchetto ? "Modifica pacchetto" : "Nuovo pacchetto"} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <Etichetta>Cliente</Etichetta>
          <select value={clienteId ?? ""} onChange={e => setClienteId(Number(e.target.value))} style={{ ...campo, borderColor: errori.cliente ? C.red : C.border }}>
            <option value="">Seleziona cliente…</option>
            {clienti.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <ErroreCampo msg={errori.cliente} />
        </div>

        <div>
          <Etichetta>Nome pacchetto</Etichetta>
          <input type="text" placeholder="es. Pacchetto 4 sessioni maggio" value={nome} onChange={e => setNome(e.target.value)} style={{ ...campo, borderColor: errori.nome ? C.red : C.border }} />
          <ErroreCampo msg={errori.nome} />
        </div>

        <div>
          <Etichetta>Numero sessioni totali</Etichetta>
          <div style={{ display: "flex", gap: 6 }}>
            {[2, 3, 4, 5, 6, 8, 10].map(n => (
              <button key={n} className="ph" onClick={() => setNumSessioni(n)}
                style={{ flex: 1, height: 44, borderRadius: 12, border: `1px solid ${numSessioni === n ? "rgba(227,194,156,0.5)" : C.border}`, background: numSessioni === n ? C.orangeLight : "rgba(255,255,255,0.05)", color: numSessioni === n ? C.orange : C.t2, fontSize: 14, cursor: "pointer" }}>
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Etichetta>Prezzo e pagamento</Etichetta>
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ ...campo, flex: 1, display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderColor: errori.prezzo ? C.red : C.border }}>
              <span style={{ fontSize: 18, color: C.t3 }}>€</span>
              <input type="number" placeholder="0" value={prezzo} onChange={e => setPrezzo(e.target.value)} min={0}
                style={{ border: "none", outline: "none", fontSize: 22, fontWeight: 700, color: C.t1, width: "100%", background: "transparent" }} />
            </div>
            <div style={{ display: "flex", borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden", flexShrink: 0 }}>
              <button onClick={() => setPagato(false)} style={{ padding: "0 12px", fontSize: 12, border: "none", cursor: "pointer", background: !pagato ? C.amberLight : "transparent", color: !pagato ? C.amber : C.t3 }}>Da saldare</button>
              <button onClick={() => setPagato(true)} style={{ padding: "0 12px", fontSize: 12, border: "none", borderLeft: `1px solid ${C.border}`, cursor: "pointer", background: pagato ? C.greenLight : "transparent", color: pagato ? C.green : C.t3 }}>Pagato</button>
            </div>
          </div>
          <ErroreCampo msg={errori.prezzo} />
        </div>

        <div>
          <Etichetta>Note (opzionale)</Etichetta>
          <textarea placeholder="es. Pagato in contanti il 5/5" value={note} onChange={e => setNote(e.target.value)} rows={2} style={{ ...campo, resize: "none" }} />
        </div>

        <Btn onClick={salva} style={{ width: "100%" }}>{pacchetto ? "Salva modifiche" : "Crea pacchetto"}</Btn>
      </div>
    </Foglio>
  );
}

// ─────────────────────────────────────────────────────────
// FOGLIO: collega una sessione del cliente al pacchetto
// ─────────────────────────────────────────────────────────

function FoglioCollega({ pacchetto, candidate, caricamento, onCollega, onClose }: {
  pacchetto: Pacchetto; candidate: SessioneCompleta[]; caricamento: boolean; onCollega: (s: SessioneCompleta) => void; onClose: () => void;
}) {
  return (
    <Foglio titolo="Aggiungi sessione" sotto={`Sessioni di ${pacchetto.clienteNome} non ancora in un pacchetto`} onClose={onClose}>
      {caricamento ? (
        <div style={{ textAlign: "center", padding: "20px 0", fontSize: 14, color: C.t2 }}>Caricamento…</div>
      ) : candidate.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px 0", fontSize: 14, color: C.t2 }}>Nessuna sessione libera da collegare</div>
      ) : candidate.map(s => (
        <div key={s.id} onClick={() => onCollega(s)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 4px", borderBottom: "1px solid rgba(255,255,255,0.07)", cursor: "pointer" }}>
          <div>
            <div style={{ fontSize: 15 }}>{s.tipo}</div>
            <div style={{ fontSize: 13, color: C.t2, marginTop: 2 }}>{formatDataBreve(s.data)} · {s.oraInizio}–{s.oraFine}</div>
          </div>
          <span className="ph" style={{ fontSize: 11, color: C.orange }}>+ Aggiungi</span>
        </div>
      ))}
    </Foglio>
  );
}

// ─────────────────────────────────────────────────────────
// CARD PACCHETTO
// ─────────────────────────────────────────────────────────

function CardPacchetto({ pacchetto, sessioni, onModifica, onElimina, onAggiungi, onScollega }: {
  pacchetto: Pacchetto; sessioni: SessioneCompleta[];
  onModifica: () => void; onElimina: () => void; onAggiungi: () => void; onScollega: (s: SessioneCompleta) => void;
}) {
  const [aperto, setAperto] = useState(false);
  const usate  = sessioni.length;
  const totale = pacchetto.numSessioni;
  const perc   = totale ? Math.min(100, Math.round((usate / totale) * 100)) : 0;
  const finito = usate >= totale;
  const svolte = sessioni.filter(s => s.data < new Date().toISOString().split("T")[0]).length;

  return (
    <Card hero={!finito}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 19, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pacchetto.clienteNome}</div>
          <div style={{ fontSize: 13, color: C.t2, marginTop: 2 }}>{pacchetto.nome}</div>
        </div>
        <Pillola colore={pacchetto.pagato ? C.green : C.amber} sfondo={pacchetto.pagato ? C.greenLight : C.amberLight}>{pacchetto.pagato ? "Pagato" : "Da saldare"}</Pillola>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "12px 0 8px" }}>
        <span className="ph" style={{ fontSize: 44, lineHeight: 1, color: finito ? C.green : C.t1 }}><Conta a={usate} /></span>
        <span style={{ fontSize: 13, color: C.t2 }}>di {totale} assegnate{svolte > 0 ? ` · ${svolte} svolte` : ""}</span>
        <span className="ph" style={{ marginLeft: "auto", fontSize: 16, color: C.orange }}>€{pacchetto.prezzoTotale}</span>
      </div>

      <div style={{ height: 9, borderRadius: 5, background: "rgba(0,0,0,0.45)", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.6)" }}>
        <div style={{ width: `${perc}%`, height: "100%", borderRadius: 5, background: finito ? "linear-gradient(135deg,#BFE0C4,#8FBF98)" : C.grad, boxShadow: "0 0 12px rgba(227,194,156,0.5)", transition: "width .4s" }} />
      </div>

      {aperto && (
        <div style={{ marginTop: 12 }}>
          {sessioni.length === 0 ? (
            <div style={{ fontSize: 13, color: C.t2, textAlign: "center", padding: "8px 0" }}>Nessuna sessione collegata</div>
          ) : sessioni.map(s => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
              <div>
                <div style={{ fontSize: 14 }}>{s.tipo}</div>
                <div style={{ fontSize: 12, color: C.t2 }}>{formatDataBreve(s.data)} · {s.oraInizio}–{s.oraFine}</div>
              </div>
              <button onClick={() => onScollega(s)} aria-label="Scollega sessione" style={{ background: "none", border: "none", color: C.t3, cursor: "pointer", padding: 6 }}><Icona nome="x" size={16} /></button>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <Btn variante="vetro" piccolo onClick={() => setAperto(!aperto)} style={{ flex: 1 }}>{aperto ? "Chiudi" : "Sessioni"}</Btn>
        {!finito && <Btn piccolo onClick={onAggiungi} style={{ flex: 1 }}>+ Aggiungi</Btn>}
        <button onClick={onModifica} aria-label="Modifica" style={{ width: 36, height: 36, borderRadius: 12, border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.08)", color: C.t1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Icona nome="edit" size={16} /></button>
        <button onClick={onElimina} aria-label="Elimina" style={{ width: 36, height: 36, borderRadius: 12, border: "none", background: C.redLight, color: C.red, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Icona nome="trash" size={16} /></button>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────
// SEZIONE PRINCIPALE
// ─────────────────────────────────────────────────────────

type Filtro = "attivi" | "saldare" | "completati";

export default function SezionePacchetti({ clienti }: { clienti: Cliente[] }) {
  const [pacchetti, setPacchetti] = useState<Pacchetto[]>([]);
  const [collegate, setCollegate] = useState<SessioneCompleta[]>([]);   // sessioni già dentro a un pacchetto
  const [loading, setLoading]     = useState(true);
  const [filtro, setFiltro]       = useState<Filtro>("attivi");
  const [toast, setToast]         = useState<string | null>(null);

  const [mostraForm, setMostraForm]     = useState(false);
  const [inModifica, setInModifica]     = useState<Pacchetto | undefined>(undefined);
  const [perCollegare, setPerCollegare] = useState<Pacchetto | null>(null);
  const [candidate, setCandidate]       = useState<SessioneCompleta[]>([]);
  const [caricaCand, setCaricaCand]     = useState(false);

  const mostraToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const carica = async () => {
    setLoading(true);
    try {
      const [righeP, righeS] = await Promise.all([
        fetchPacchetti(),
        req("/sessioni?pacchetto_id=not.is.null&order=data.asc"),
      ]);
      setPacchetti(righeP.map(dbToPacchetto));
      setCollegate((righeS ?? []).map(dbToSessione));
    } catch { /* silenzioso */ } finally { setLoading(false); }
  };
  useEffect(() => { carica(); }, []);

  const sessioniDi = (p: Pacchetto) => collegate.filter(s => s.pacchettoId === p.id);
  const finito = (p: Pacchetto) => sessioniDi(p).length >= p.numSessioni;

  const attivi     = pacchetti.filter(p => !finito(p));
  const daSaldare  = pacchetti.filter(p => !p.pagato);
  const completati = pacchetti.filter(p => finito(p));
  const mostrati   = filtro === "attivi" ? attivi : filtro === "saldare" ? daSaldare : completati;

  // ── azioni ──
  const payloadDa = (d: DatiPacchetto) => ({
    cliente_nome: d.clienteNome, cliente_email: d.clienteEmail, nome: d.nome,
    num_sessioni: d.numSessioni, prezzo_totale: d.prezzoTotale, pagato: d.pagato, note: d.note,
  });

  const handleSalva = async (d: DatiPacchetto) => {
    try {
      if (inModifica) {
        await aggiornaPacchetto(inModifica.id, payloadDa(d));
        setPacchetti(prev => prev.map(p => p.id === inModifica.id ? { ...p, ...d } : p));
        mostraToast("Pacchetto aggiornato");
      } else {
        const row = await inserisciPacchetto(payloadDa(d));
        setPacchetti(prev => [dbToPacchetto(row), ...prev]);
        mostraToast("Pacchetto creato");
      }
      setMostraForm(false); setInModifica(undefined);
    } catch { alert("Errore nel salvare il pacchetto."); }
  };

  const handleElimina = async (p: Pacchetto) => {
    if (!confirm(`Eliminare il pacchetto di ${p.clienteNome}?`)) return;
    try {
      await eliminaPacchetto(p.id);
      setPacchetti(prev => prev.filter(x => x.id !== p.id));
      mostraToast("Pacchetto eliminato");
    } catch { alert("Errore nell'eliminazione."); }
  };

  const apriCollega = async (p: Pacchetto) => {
    setPerCollegare(p); setCandidate([]); setCaricaCand(true);
    try {
      const righe = await req(`/sessioni?cliente_email=eq.${encodeURIComponent(p.clienteEmail)}&pacchetto_id=is.null&order=data.desc&limit=40`);
      setCandidate((righe ?? []).map(dbToSessione));
    } catch { /* silenzioso */ } finally { setCaricaCand(false); }
  };

  const handleCollega = async (s: SessioneCompleta) => {
    if (!perCollegare) return;
    try {
      await collegaSessioneAPacchetto(s.id, perCollegare.id);
      setCollegate(prev => [...prev, { ...s, pacchettoId: perCollegare.id }]);
      setPerCollegare(null);
      mostraToast("Sessione aggiunta al pacchetto");
    } catch { alert("Errore nel collegamento."); }
  };

  const handleScollega = async (s: SessioneCompleta) => {
    try {
      await collegaSessioneAPacchetto(s.id, null);
      setCollegate(prev => prev.filter(x => x.id !== s.id));
      mostraToast("Sessione scollegata");
    } catch { alert("Errore nello scollegamento."); }
  };

  const chip = (id: Filtro, label: string, n: number) => (
    <button key={id} onClick={() => setFiltro(id)}
      style={{ fontSize: 13, padding: "8px 14px", borderRadius: 18, cursor: "pointer", whiteSpace: "nowrap", border: `1px solid ${filtro === id ? "rgba(227,194,156,0.35)" : "transparent"}`, background: filtro === id ? "rgba(227,194,156,0.2)" : "rgba(255,255,255,0.07)", color: filtro === id ? C.orange : "rgba(243,238,231,0.7)" }}>
      {label}{n > 0 ? ` ${n}` : ""}
    </button>
  );

  return (
    <>
      <Toast msg={toast} />
      {mostraForm && <FoglioPacchetto pacchetto={inModifica} clienti={clienti} onSalva={handleSalva} onClose={() => { setMostraForm(false); setInModifica(undefined); }} />}
      {perCollegare && <FoglioCollega pacchetto={perCollegare} candidate={candidate} caricamento={caricaCand} onCollega={handleCollega} onClose={() => setPerCollegare(null)} />}

      <Pagina titolo="Pacchetti" sotto="Sessioni a pacchetto dei tuoi clienti"
        azione={
          <button onClick={() => { setInModifica(undefined); setMostraForm(true); }} aria-label="Nuovo pacchetto"
            style={{ width: 44, height: 44, borderRadius: "50%", border: "none", background: C.grad, color: C.onAccent, boxShadow: SOMBRA_BTN, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Icona nome="plus" size={22} />
          </button>}>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {chip("attivi", "Attivi", attivi.length)}
          {chip("saldare", "Da saldare", daSaldare.length)}
          {chip("completati", "Completati", completati.length)}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: C.t2, fontSize: 14 }}>Caricamento…</div>
        ) : mostrati.length === 0 ? (
          <Card style={{ textAlign: "center", padding: 28 }}>
            <div style={{ fontSize: 16 }}>{pacchetti.length === 0 ? "Nessun pacchetto creato" : "Nessun pacchetto in questo elenco"}</div>
            {pacchetti.length === 0 && <div style={{ marginTop: 14 }}><Btn piccolo onClick={() => setMostraForm(true)}>+ Crea il primo pacchetto</Btn></div>}
          </Card>
        ) : mostrati.map(p => (
          <CardPacchetto key={p.id} pacchetto={p} sessioni={sessioniDi(p)}
            onModifica={() => { setInModifica(p); setMostraForm(true); }}
            onElimina={() => handleElimina(p)}
            onAggiungi={() => apriCollega(p)}
            onScollega={handleScollega} />
        ))}
      </Pagina>
    </>
  );
}
