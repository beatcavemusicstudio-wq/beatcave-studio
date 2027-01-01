/**
 * BEATCAVE STUDIO — App principale (gestionale)
 * File: src/App.tsx
 *
 * Guscio dell'app: barra laterale (computer), barra in basso (telefono),
 * schermata "Oggi" e collegamento a tutte le sezioni.
 * Lo stile condiviso (colori, Phonk, ombre, animazioni) sta in tema.tsx.
 */

import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import type { SessioneCompleta, Prenotazione, Cliente } from "./types";
import {
  fetchSessioniFuture, fetchClienti, inserisciSessione, aggiornaSessione,
  eliminaSessione, inserisciCliente, aggiornaCliente,
  dbToSessione, dbToCliente,
} from "./supabase";
import NuovaPrenotazione from "./NuovaPrenotazione";
import SchedaSessione from "./SchedaSessione";
import SezioneClienti from "./SchedaCliente";
import SezioneFatture from "./SezioneFatture";
import SezioneCalendario from "./SezioneCalendario";
import SezioneDisponibilita from "./SezioneDisponibilita";
import SezioneRichieste from "./SezioneRichieste";
import SezionePacchetti from "./SezionePacchetti";
import SezioneStorage from "./SezioneStorage";
import SezioneInstagram from "./SezioneInstagram";
import { contaRichiesteInAttesa } from "./beatcaveApi";
import {
  C, Card, Btn, Pagina, Foglio, Logo, Sfondo, Icona, Conta, Pillola,
  TEMA_CSS, TIPO_COLORI, SOMBRA_BAR, SOMBRA_BTN, VETRO, MESI, MESI_BREVI,
  oggiISO, noAcc, formatDataBreve,
} from "./tema";

type TabId = "home" | "calendario" | "richieste" | "pacchetti" | "clienti" | "fatture" | "disponibilita" | "storage" | "instagram";
type Schermata = "home" | "nuova-prenotazione" | "scheda-sessione" | "clienti" | "fatture" | "calendario" | "disponibilita" | "richieste" | "pacchetti" | "storage" | "instagram";
type StatoSessione = "in_corso" | "confermata" | "da_confermare";

const FONT = "'SF Pro Text','Helvetica Neue',Arial,sans-serif";

/** "Oggi", "Domani" oppure "Sab 3 Gen" */
function etichettaGiorno(iso: string): string {
  if (iso === oggiISO()) return "Oggi";
  const domani = new Date(); domani.setDate(domani.getDate() + 1);
  if (iso === domani.toISOString().split("T")[0]) return "Domani";
  const d = new Date(iso + "T12:00:00");
  const gg = d.toLocaleDateString("it-IT", { weekday: "short" });
  return `${gg.charAt(0).toUpperCase() + gg.slice(1)} ${d.getDate()} ${MESI_BREVI[d.getMonth()]}`;
}

function badgeConfig(stato: StatoSessione) {
  switch (stato) {
    case "in_corso":      return { label: "In corso",      bg: C.orangeLight, color: C.orange };
    case "confermata":    return { label: "Confermata",    bg: C.greenLight,  color: C.green  };
    case "da_confermare": return { label: "Da confermare", bg: C.amberLight,  color: C.amber  };
  }
}

// ─────────────────────────────────────────────────────────
// SCHERMATE DI SERVIZIO
// ─────────────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <div style={{ width: "100%", minHeight: "100dvh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
      <Logo altezza={36} />
      <div style={{ display: "flex", gap: 6, marginTop: 24 }}>
        {[0, 1, 2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: C.orange, opacity: 0.3 + i * 0.3 }} />)}
      </div>
    </div>
  );
}

function ErrorScreen({ msg, onRetry }: { msg: string; onRetry: () => void }) {
  return (
    <div style={{ width: "100%", minHeight: "100dvh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, fontFamily: FONT, color: C.t1 }}>
      <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 8 }}>Errore di connessione</div>
      <div style={{ fontSize: 14, color: C.t2, marginBottom: 24, textAlign: "center" }}>{msg}</div>
      <Btn onClick={onRetry}>Riprova</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// NAVIGAZIONE
// ─────────────────────────────────────────────────────────

const VOCI_ALTRO: { id: TabId; label: string }[] = [
  { id: "clienti",       label: "Clienti" },
  { id: "fatture",       label: "Fatture" },
  { id: "disponibilita", label: "Disponibilità" },
  { id: "storage",       label: "Beatcave Cloud" },
  { id: "instagram",     label: "Instagram" },
];

function Pallino({ n }: { n: number }) {
  if (n <= 0) return null;
  return <span style={{ background: C.grad, color: C.onAccent, fontSize: 10, fontWeight: 700, minWidth: 18, height: 18, padding: "0 5px", borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{n}</span>;
}

/** Barra laterale (computer) */
function Sidebar({ activeTab, onChange, richiesteInAttesa }: { activeTab: TabId; onChange: (t: TabId) => void; richiesteInAttesa: number }) {
  const d = new Date();
  const gg = d.toLocaleDateString("it-IT", { weekday: "long" });
  const data = `${gg.charAt(0).toUpperCase() + gg.slice(1)} ${d.getDate()} ${MESI[d.getMonth()]}`;
  const voci: { id: TabId; label: string; icona: string; badge?: number }[] = [
    { id: "home",          label: "Oggi",           icona: "home" },
    { id: "calendario",    label: "Calendario",     icona: "calendario" },
    { id: "richieste",     label: "Richieste",      icona: "richieste", badge: richiesteInAttesa },
    { id: "pacchetti",     label: "Pacchetti",      icona: "pacchetti" },
    { id: "clienti",       label: "Clienti",        icona: "clienti" },
    { id: "fatture",       label: "Fatture",        icona: "fatture" },
    { id: "disponibilita", label: "Disponibilità",  icona: "disponibilita" },
    { id: "storage",       label: "Beatcave Cloud", icona: "storage" },
    { id: "instagram",     label: "Instagram",      icona: "instagram" },
  ];
  return (
    <div className="bc-sidebar">
      <div style={{ padding: "4px 8px 18px" }}>
        <Logo altezza={28} />
        <div style={{ fontSize: 12, color: C.t3, marginTop: 8 }}>{data}</div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
        {voci.map(v => {
          const on = activeTab === v.id;
          return (
            <button key={v.id} onClick={() => onChange(v.id)}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 12px", borderRadius: 14, cursor: "pointer", border: `1px solid ${on ? "rgba(227,194,156,0.3)" : "transparent"}`, background: on ? "linear-gradient(145deg,rgba(227,194,156,0.22),rgba(181,135,99,0.06))" : "transparent", color: on ? C.orange : C.t2, boxShadow: on ? "0 6px 18px rgba(0,0,0,0.35)" : "none" }}>
              <Icona nome={v.icona} size={20} />
              <span style={{ fontSize: 14, flex: 1, textAlign: "left", color: on ? C.t1 : C.t2 }}>{v.label}</span>
              <Pallino n={v.badge ?? 0} />
            </button>
          );
        })}
      </div>
      <div style={{ padding: "12px 8px 0", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", gap: 10 }}>
        <div className="ph" style={{ width: 34, height: 34, borderRadius: "50%", background: C.grad, color: C.onAccent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, boxShadow: SOMBRA_BTN }}>VS</div>
        <div>
          <div style={{ fontSize: 13, color: C.t1 }}>Admin</div>
          <div style={{ fontSize: 11, color: C.t3 }}>Beatcave Studio</div>
        </div>
      </div>
    </div>
  );
}

/** Barra in basso fluttuante (telefono): 4 voci + "Altro" */
function TabBar({ active, onChange, richiesteInAttesa }: { active: TabId; onChange: (t: TabId) => void; richiesteInAttesa: number }) {
  const [mostraAltro, setMostraAltro] = useState(false);
  const altroAttivo = VOCI_ALTRO.some(v => v.id === active);
  const voci: { id: TabId; label: string; icona: string; badge?: number }[] = [
    { id: "home",       label: "Oggi",       icona: "home" },
    { id: "calendario", label: "Calendario", icona: "calendario" },
    { id: "richieste",  label: "Richieste",  icona: "richieste", badge: richiesteInAttesa },
    { id: "pacchetti",  label: "Pacchetti",  icona: "pacchetti" },
  ];
  const bottone = (on: boolean, onClick: () => void, icona: string, label: string, badge = 0) => (
    <button key={label} onClick={onClick} style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: on ? C.orange : "rgba(243,238,231,0.55)", position: "relative", padding: "6px 0" }}>
      <Icona nome={icona} size={22} />
      <span style={{ fontSize: 10 }}>{label}</span>
      {badge > 0 && <span style={{ position: "absolute", top: 0, left: "50%", marginLeft: 6, background: C.grad, color: C.onAccent, fontSize: 9, fontWeight: 700, minWidth: 16, height: 16, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>{badge}</span>}
    </button>
  );
  return (
    <>
      {mostraAltro && (
        <Foglio titolo="Altro" onClose={() => setMostraAltro(false)}>
          {VOCI_ALTRO.map(v => (
            <button key={v.id} onClick={() => { onChange(v.id); setMostraAltro(false); }}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "14px 12px", marginBottom: 6, borderRadius: 16, border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.05)", color: C.t1, cursor: "pointer", fontSize: 16 }}>
              <span style={{ color: C.orange, display: "flex" }}><Icona nome={v.id} size={22} /></span>
              <span style={{ flex: 1, textAlign: "left" }}>{v.label}</span>
              <span style={{ color: C.t3, display: "flex" }}><Icona nome="chevron" size={16} /></span>
            </button>
          ))}
        </Foglio>
      )}
      <div className="bc-tabbar" style={{ position: "fixed", left: 14, right: 14, bottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)", height: 66, borderRadius: 33, background: "rgba(40,34,30,0.85)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.10)", boxShadow: SOMBRA_BAR, alignItems: "center", padding: "0 8px", zIndex: 50 }}>
        {voci.map(v => bottone(active === v.id, () => onChange(v.id), v.icona, v.label, v.badge))}
        {bottone(altroAttivo, () => setMostraAltro(true), "altro", "Altro")}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────
// SCHERMATA "OGGI"
// ─────────────────────────────────────────────────────────

function HomeOggi({ sessioni, richiesteInAttesa, onApri, onRichieste, onNuova }: {
  sessioni: SessioneCompleta[]; richiesteInAttesa: number;
  onApri: (s: SessioneCompleta) => void; onRichieste: () => void; onNuova: () => void;
}) {
  const oggi = oggiISO();
  const ordinate = [...sessioni].sort((a, b) => a.data.localeCompare(b.data) || a.oraInizio.localeCompare(b.oraInizio));
  const sessioniOggi = ordinate.filter(s => s.data === oggi);
  const incassoOggi = sessioniOggi.filter(s => s.pagato).reduce((acc, s) => acc + s.prezzo, 0);
  const prossima = ordinate[0];
  const perGiorno = ordinate.reduce((acc, s) => { (acc[s.data] = acc[s.data] ?? []).push(s); return acc; }, {} as Record<string, SessioneCompleta[]>);
  const giorni = Object.keys(perGiorno).sort();

  const d = new Date();
  const gg = d.toLocaleDateString("it-IT", { weekday: "long" });
  const dataLunga = `${gg.charAt(0).toUpperCase() + gg.slice(1)} ${d.getDate()} ${MESI[d.getMonth()]}`;

  return (
    <>
      <Pagina titolo="Oggi" sotto={dataLunga}>

        {prossima ? (
          <Card hero onClick={() => onApri(prossima)} style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="ph" style={{ fontSize: 11, color: C.orange, letterSpacing: 1.6 }}>Prossima sessione</span>
              <Pillola colore={badgeConfig(prossima.stato as StatoSessione).color} sfondo={badgeConfig(prossima.stato as StatoSessione).bg}>{badgeConfig(prossima.stato as StatoSessione).label}</Pillola>
            </div>
            <div className="ph" style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: 0.3, marginTop: 8 }}>{noAcc(formatDataBreve(prossima.data))}</div>
            <div style={{ fontSize: 17, marginTop: 6 }}>{["Oggi", "Domani"].includes(etichettaGiorno(prossima.data)) ? `${etichettaGiorno(prossima.data)} · ` : ""}{prossima.oraInizio} – {prossima.oraFine} · {prossima.tipo}</div>
            <div style={{ fontSize: 14, color: C.t2, marginTop: 2 }}>{prossima.cliente}</div>
          </Card>
        ) : (
          <Card style={{ textAlign: "center", padding: 24 }}>
            <div style={{ fontSize: 16 }}>Nessuna sessione in programma</div>
            <div style={{ fontSize: 13, color: C.t2, marginTop: 4 }}>Tocca il + per aggiungerne una.</div>
          </Card>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
          {[
            { val: sessioniOggi.length, lbl: "sessioni oggi", pre: "" },
            { val: richiesteInAttesa,   lbl: "richieste",     pre: "" },
            { val: incassoOggi,         lbl: "incasso oggi",  pre: "€" },
          ].map(item => (
            <Card key={item.lbl} style={{ padding: "14px 12px" }}>
              <div className="ph" style={{ fontSize: 28, color: C.orange, lineHeight: 1 }}>{item.pre}<Conta a={item.val} /></div>
              <div style={{ fontSize: 12, color: C.t2, marginTop: 6 }}>{item.lbl}</div>
            </Card>
          ))}
        </div>

        {richiesteInAttesa > 0 && (
          <Card style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div className="ph" style={{ fontSize: 10, color: C.t2, letterSpacing: 1.4 }}>Da confermare</div>
              <div style={{ fontSize: 17, marginTop: 5 }}>{richiesteInAttesa} {richiesteInAttesa === 1 ? "richiesta in attesa" : "richieste in attesa"}</div>
            </div>
            <Btn piccolo onClick={onRichieste}>Apri</Btn>
          </Card>
        )}

        {giorni.length > 0 && <div className="ph" style={{ fontSize: 10, color: C.t2, letterSpacing: "1.4px", marginTop: 6 }}>Prossime sessioni</div>}
        {giorni.map(g => (
          <div key={g}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span className="ph" style={{ fontSize: 12, color: g === oggi ? C.orange : C.t2, letterSpacing: 1 }}>{noAcc(etichettaGiorno(g))}</span>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
              <span style={{ fontSize: 11, color: C.t3 }}>{perGiorno[g].length} sess.</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {perGiorno[g].map(s => {
                const b = badgeConfig(s.stato as StatoSessione);
                return (
                  <Card key={s.id} onClick={() => onApri(s)} style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 4, height: 40, borderRadius: 2, background: TIPO_COLORI[s.tipo] ?? C.orange, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.cliente}</div>
                      <div style={{ fontSize: 12, color: C.t2, marginTop: 2 }}>
                        {s.oraInizio} – {s.oraFine} · {s.tipo}
                        {s.pagato && <span style={{ marginLeft: 6, color: C.green }}>· €{s.prezzo} pagato</span>}
                      </div>
                    </div>
                    <Pillola colore={b.color} sfondo={b.bg}>{b.label}</Pillola>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </Pagina>

      {/* Pulsante + per una nuova prenotazione (fuori da Pagina, così resta fisso) */}
      <button className="bc-fab" onClick={onNuova} aria-label="Nuova prenotazione"
        style={{ position: "fixed", right: 20, bottom: "calc(env(safe-area-inset-bottom, 0px) + 96px)", width: 56, height: 56, borderRadius: "50%", border: "none", background: C.grad, color: C.onAccent, boxShadow: "0 10px 26px rgba(181,135,99,0.45), inset 0 1px 0 rgba(255,255,255,0.35)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 40 }}>
        <Icona nome="plus" size={26} />
      </button>
    </>
  );
}

// ─────────────────────────────────────────────────────────
// APP PRINCIPALE
// ─────────────────────────────────────────────────────────

export default function App() {
  const [schermata, setSchermata]           = useState<Schermata>("home");
  const [activeTab, setActiveTab]           = useState<TabId>("home");
  const [sessioni, setSessioni]             = useState<SessioneCompleta[]>([]);
  const [clienti, setClienti]               = useState<Cliente[]>([]);
  const [sessioneAttiva, setSessioneAttiva] = useState<SessioneCompleta | null>(null);
  const [loading, setLoading]               = useState(true);
  const [errore, setErrore]                 = useState<string | null>(null);
  const [dataPreselezionata, setDataPresel] = useState<string | undefined>(undefined);
  const [richiesteInAttesa, setRichieste]   = useState(0);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = TEMA_CSS;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  const caricaDati = async () => {
    setLoading(true);
    setErrore(null);
    try {
      const [righeSessioni, righeClienti, numRichieste] = await Promise.all([
        fetchSessioniFuture(),
        fetchClienti(),
        contaRichiesteInAttesa(),
      ]);
      setSessioni(righeSessioni.map(dbToSessione));
      setClienti(righeClienti.map(dbToCliente));
      setRichieste(numRichieste);
    } catch {
      setErrore("Impossibile connettersi al database. Controlla la connessione.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { caricaDati(); }, []);

  // Ricarica il badge ogni 30 secondi
  useEffect(() => {
    const interval = setInterval(() => {
      contaRichiesteInAttesa().then(setRichieste);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleNuovoCliente = async (dati: { nome: string; email: string; telefono: string }): Promise<Cliente> => {
    const row = await inserisciCliente(dati);
    const nuovoCliente = dbToCliente(row);
    setClienti(prev => [...prev, nuovoCliente].sort((a, b) => a.nome.localeCompare(b.nome)));
    return nuovoCliente;
  };

  const handleNuovaPrenotazione = async (p: Prenotazione) => {
    try {
      const row = await inserisciSessione({
        cliente_nome: p.clienteNome, cliente_email: p.clienteEmail,
        data: p.data, ora_inizio: p.oraInizio, ora_fine: p.oraFine,
        tipo: p.tipo, stato: "confermata", prezzo: p.prezzo, pagato: p.pagato,
        note: p.note, pacchetto_id: p.pacchettoId ?? null,
      });
      const nuova = dbToSessione(row);
      if (nuova.data >= oggiISO()) {
        setSessioni(prev => [...prev, nuova].sort((a, b) => a.data.localeCompare(b.data) || a.oraInizio.localeCompare(b.oraInizio)));
      }
    } catch { alert("Errore nel salvare la prenotazione. Riprova."); }
    setDataPresel(undefined);
    if (activeTab === "calendario") setSchermata("calendario");
    else { setSchermata("home"); setActiveTab("home"); }
  };

  const handleAggiornaSessione = async (aggiornata: SessioneCompleta) => {
    try {
      await aggiornaSessione(aggiornata.id, {
        cliente_nome: aggiornata.cliente, cliente_email: aggiornata.clienteEmail,
        data: aggiornata.data, ora_inizio: aggiornata.oraInizio, ora_fine: aggiornata.oraFine,
        tipo: aggiornata.tipo, stato: aggiornata.stato, prezzo: aggiornata.prezzo,
        pagato: aggiornata.pagato, note: aggiornata.note,
      });
      setSessioni(prev => prev.map(s => s.id === aggiornata.id ? aggiornata : s));
      setSessioneAttiva(aggiornata);
    } catch { alert("Errore nell'aggiornare la sessione."); }
  };

  const handleEliminaSessione = async (id: number) => {
    try {
      await eliminaSessione(id);
      setSessioni(prev => prev.filter(s => s.id !== id));
    } catch { alert("Errore nell'eliminare la sessione."); }
  };

  const handleDuplicaSessione = async (duplicata: SessioneCompleta) => {
    try {
      const row = await inserisciSessione({
        cliente_nome: duplicata.cliente, cliente_email: duplicata.clienteEmail,
        data: duplicata.data, ora_inizio: duplicata.oraInizio, ora_fine: duplicata.oraFine,
        tipo: duplicata.tipo, stato: "confermata", prezzo: duplicata.prezzo,
        pagato: false, note: duplicata.note, pacchetto_id: null,
      });
      const nuova = dbToSessione(row);
      if (nuova.data >= oggiISO()) {
        setSessioni(prev => [...prev, nuova].sort((a, b) => a.data.localeCompare(b.data) || a.oraInizio.localeCompare(b.oraInizio)));
      }
    } catch { alert("Errore nella duplicazione."); }
  };

  const handleAggiungiCliente = async (dati: Omit<Cliente, "id" | "dataCreazioneISO">) => {
    try { await handleNuovoCliente(dati); }
    catch { alert("Errore nell'aggiungere il cliente."); }
  };

  const handleModificaCliente = async (aggiornato: Cliente) => {
    try {
      await aggiornaCliente(aggiornato.id, { nome: aggiornato.nome, email: aggiornato.email, telefono: aggiornato.telefono });
      setClienti(prev => prev.map(c => c.id === aggiornato.id ? aggiornato : c));
    } catch { alert("Errore nell'aggiornare il cliente."); }
  };

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === "clienti")         setSchermata("clienti");
    else if (tab === "fatture")    setSchermata("fatture");
    else if (tab === "calendario") setSchermata("calendario");
    else if (tab === "disponibilita") setSchermata("disponibilita");
    else if (tab === "richieste")  { setSchermata("richieste"); contaRichiesteInAttesa().then(setRichieste); }
    else if (tab === "pacchetti")  setSchermata("pacchetti");
    else if (tab === "storage")    setSchermata("storage");
    else if (tab === "instagram")  setSchermata("instagram");
    else setSchermata("home");
  };

  const aprireNuovaPrenotazione = (data?: string) => {
    setDataPresel(data);
    setSchermata("nuova-prenotazione");
  };

  if (loading) return <LoadingScreen />;
  if (errore)  return <ErrorScreen msg={errore} onRetry={caricaDati} />;

  if (schermata === "nuova-prenotazione") {
    return (
      <NuovaPrenotazione
        clienti={clienti}
        dataIniziale={dataPreselezionata}
        onSalva={handleNuovaPrenotazione}
        onClose={() => {
          setDataPresel(undefined);
          if (activeTab === "calendario") setSchermata("calendario");
          else setSchermata("home");
        }}
        onNuovoCliente={handleNuovoCliente}
      />
    );
  }

  if (schermata === "scheda-sessione" && sessioneAttiva) {
    return (
      <div className="bc-app" style={{ fontFamily: FONT, WebkitFontSmoothing: "antialiased" }}>
        <Sfondo />
        <Sidebar activeTab={activeTab} onChange={handleTabChange} richiesteInAttesa={richiesteInAttesa} />
        <div className="bc-main">
          <SchedaSessione
            sessione={sessioneAttiva}
            onClose={() => {
              if (activeTab === "calendario") setSchermata("calendario");
              else { setSchermata("home"); setSessioneAttiva(null); }
            }}
            onAggiorna={handleAggiornaSessione}
            onElimina={handleEliminaSessione}
            onDuplica={handleDuplicaSessione}
          />
        </div>
      </div>
    );
  }

  // Cornice comune: sfondo con aloni, barra laterale (computer), barra in basso (telefono)
  const wrap = (content: ReactNode) => (
    <div className="bc-app" style={{ fontFamily: FONT, WebkitFontSmoothing: "antialiased" }}>
      <Sfondo />
      <Sidebar activeTab={activeTab} onChange={handleTabChange} richiesteInAttesa={richiesteInAttesa} />
      <div className="bc-main">{content}</div>
      <TabBar active={activeTab} onChange={handleTabChange} richiesteInAttesa={richiesteInAttesa} />
    </div>
  );

  // Dopo aver accettato una richiesta: aggiorna il pallino e le sessioni in programma
  const dopoRichiesta = () => {
    contaRichiesteInAttesa().then(setRichieste);
    fetchSessioniFuture().then(r => setSessioni(r.map(dbToSessione))).catch(() => { /* silenzioso */ });
  };

  if (schermata === "calendario")    return wrap(<SezioneCalendario onApriSessione={s => { setSessioneAttiva(s); setSchermata("scheda-sessione"); }} onNuovaPrenotazione={aprireNuovaPrenotazione} />);
  if (schermata === "clienti")       return wrap(<SezioneClienti clienti={clienti} sessioni={sessioni} onClose={() => { setSchermata("home"); setActiveTab("home"); }} onAggiungiCliente={handleAggiungiCliente} onModificaCliente={handleModificaCliente} onNuovaPrenotazione={(_id) => aprireNuovaPrenotazione()} />);
  if (schermata === "fatture")       return wrap(<SezioneFatture />);
  if (schermata === "disponibilita") return wrap(<SezioneDisponibilita />);
  if (schermata === "richieste")     return wrap(<SezioneRichieste onCambio={dopoRichiesta} />);
  if (schermata === "pacchetti")     return wrap(<SezionePacchetti clienti={clienti} />);
  if (schermata === "storage") return wrap(<SezioneStorage />);
  if (schermata === "instagram") return wrap(<SezioneInstagram />);

  // ── OGGI ──
  return wrap(
    <HomeOggi
      sessioni={sessioni}
      richiesteInAttesa={richiesteInAttesa}
      onApri={s => { setSessioneAttiva(s); setSchermata("scheda-sessione"); }}
      onRichieste={() => handleTabChange("richieste")}
      onNuova={() => aprireNuovaPrenotazione()}
    />
  );
}
