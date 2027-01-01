/**
 * BEATCAVE STUDIO — Sezione Instagram (gestionale)
 * File: src/SezioneInstagram.tsx
 *
 * Da qui scegli cosa far vedere ai clienti nella loro home:
 *  - POST: foto + titolo + link al post su Instagram
 *  - STORIE: una foto che resta visibile 24 ore, poi sparisce da sola
 * Le foto vengono ridotte automaticamente, così l'app resta veloce.
 */
import { useState, useEffect, useRef } from "react";
import { req } from "./beatcaveApi";
import { C, Card, Btn, Pagina, Foglio, Etichetta, Icona, Toast, campo } from "./tema";

interface Contenuto {
  id: number; tipo: "post" | "storia"; titolo: string | null; link: string | null;
  immagine: string; scade_il: string | null; created_at: string;
}

/** Riduce la foto (max 900px) e la trasforma in testo, pronta da salvare */
function riduciFoto(file: File, lato = 900, qualita = 0.72): Promise<string> {
  return new Promise((ok, no) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, lato / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", qualita));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Foto non leggibile")); };
    img.src = url;
  });
}

function FoglioNuovo({ tipo, onClose, onSalvato }: { tipo: "post" | "storia"; onClose: () => void; onSalvato: () => void }) {
  const [titolo, setTitolo] = useState("");
  const [link, setLink]     = useState("");
  const [foto, setFoto]     = useState<string | null>(null);
  const [errore, setErrore] = useState("");
  const [invio, setInvio]   = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const scegli = async (f?: File | null) => {
    if (!f) return;
    setErrore("");
    try { setFoto(await riduciFoto(f)); } catch { setErrore("Non riesco a leggere questa foto."); }
  };

  const salva = async () => {
    if (!foto) { setErrore("Scegli prima una foto."); return; }
    if (tipo === "post" && !link.trim()) { setErrore("Incolla il link del post."); return; }
    setInvio(true);
    try {
      await req("/instagram_contenuti", {
        method: "POST",
        body: JSON.stringify({
          tipo,
          titolo: titolo.trim() || null,
          link: link.trim() || null,
          immagine: foto,
          scade_il: tipo === "storia" ? new Date(Date.now() + 24 * 3600 * 1000).toISOString() : null,
        }),
      });
      onSalvato();
    } catch {
      setErrore("Non sono riuscito a salvare. Hai creato la tabella nel database?");
      setInvio(false);
    }
  };

  return (
    <Foglio titolo={tipo === "post" ? "Nuovo post" : "Nuova storia"} sotto={tipo === "storia" ? "Resta visibile 24 ore" : "Compare come ultimo post nella home"} onClose={onClose}>
      <input ref={input} type="file" accept="image/*" style={{ display: "none" }} onChange={e => scegli(e.target.files?.[0])} />
      <div onClick={() => input.current?.click()}
        style={{ height: foto ? undefined : 150, borderRadius: 18, border: `1.5px dashed ${C.border}`, background: "rgba(0,0,0,0.28)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden", color: C.t2, fontSize: 14 }}>
        {foto ? <img src={foto} alt="" style={{ width: "100%", maxHeight: 260, objectFit: "cover", display: "block" }} /> : "Tocca per scegliere la foto"}
      </div>
      {foto && <div style={{ textAlign: "center", marginTop: 8 }}><Btn variante="vetro" piccolo onClick={() => input.current?.click()}>Cambia foto</Btn></div>}

      {tipo === "post" && (
        <>
          <div style={{ marginTop: 14 }}><Etichetta>Titolo breve</Etichetta></div>
          <input style={{ ...campo, marginTop: 6 }} value={titolo} maxLength={70} placeholder="Es. Esce venerdì il nuovo singolo" onChange={e => setTitolo(e.target.value)} />
          <div style={{ marginTop: 14 }}><Etichetta>Link del post su Instagram</Etichetta></div>
          <input style={{ ...campo, marginTop: 6 }} value={link} inputMode="url" placeholder="https://www.instagram.com/p/..." onChange={e => setLink(e.target.value)} />
        </>
      )}
      {tipo === "storia" && (
        <>
          <div style={{ marginTop: 14 }}><Etichetta>Titolo (facoltativo)</Etichetta></div>
          <input style={{ ...campo, marginTop: 6 }} value={titolo} maxLength={14} placeholder="Es. Backstage" onChange={e => setTitolo(e.target.value)} />
        </>
      )}

      {errore && <div style={{ color: C.red, fontSize: 13, marginTop: 12 }}>{errore}</div>}
      <div style={{ marginTop: 18 }}><Btn onClick={salva} disabled={invio} style={{ width: "100%", justifyContent: "center" }}>{invio ? "Salvo…" : "Pubblica nell'app"}</Btn></div>
    </Foglio>
  );
}

export default function SezioneInstagram() {
  const [righe, setRighe]   = useState<Contenuto[]>([]);
  const [carico, setCarico] = useState(true);
  const [nuovo, setNuovo]   = useState<null | "post" | "storia">(null);
  const [toast, setToast]   = useState<string | null>(null);

  const dici = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  const carica = async () => {
    try {
      const r = await req("/instagram_contenuti?select=*&order=created_at.desc&limit=40");
      setRighe(Array.isArray(r) ? r : []);
    } catch { setRighe([]); }
    setCarico(false);
  };
  useEffect(() => { carica(); }, []);

  const elimina = async (id: number) => {
    if (!window.confirm("Togliere questo contenuto dall'app?")) return;
    try { await req(`/instagram_contenuti?id=eq.${id}`, { method: "DELETE" }); dici("Rimosso"); carica(); }
    catch { dici("Errore, riprova"); }
  };

  const adesso = Date.now();
  const storieAttive = righe.filter(r => r.tipo === "storia" && r.scade_il && new Date(r.scade_il).getTime() > adesso);
  const storieScadute = righe.filter(r => r.tipo === "storia" && !(r.scade_il && new Date(r.scade_il).getTime() > adesso));
  const post = righe.filter(r => r.tipo === "post");

  const ore = (iso: string) => {
    const m = Math.max(0, Math.round((new Date(iso).getTime() - adesso) / 60000));
    return m >= 60 ? `${Math.floor(m / 60)} h` : `${m} min`;
  };

  const Miniatura = ({ r, sotto }: { r: Contenuto; sotto: string }) => (
    <Card style={{ padding: 10, display: "flex", gap: 12, alignItems: "center", marginTop: 8 }}>
      <img src={r.immagine} alt="" style={{ width: 56, height: 56, borderRadius: r.tipo === "storia" ? 28 : 12, objectFit: "cover", flex: "none" }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, color: C.t1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.titolo || (r.tipo === "storia" ? "Storia" : "Post senza titolo")}</div>
        <div style={{ fontSize: 12, color: C.t2, marginTop: 2 }}>{sotto}</div>
      </div>
      <button onClick={() => elimina(r.id)} aria-label="Rimuovi" style={{ width: 38, height: 38, borderRadius: 12, border: `1px solid ${C.border}`, background: C.redLight, color: C.red, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icona nome="trash" size={18} />
      </button>
    </Card>
  );

  return (
    <Pagina titolo="Instagram" sotto="Cosa vedono i clienti nella home">
      <div style={{ display: "flex", gap: 10 }}>
        <Btn onClick={() => setNuovo("storia")} style={{ flex: 1, justifyContent: "center" }}>+ Storia</Btn>
        <Btn variante="vetro" onClick={() => setNuovo("post")} style={{ flex: 1, justifyContent: "center" }}>+ Post</Btn>
      </div>

      {carico && <div style={{ color: C.t2, textAlign: "center", marginTop: 40 }}>Carico…</div>}

      {!carico && (
        <>
          <div style={{ marginTop: 22 }}><Etichetta>Storie attive ({storieAttive.length})</Etichetta></div>
          {storieAttive.length === 0 && <div style={{ color: C.t3, fontSize: 13, marginTop: 8 }}>Nessuna storia in questo momento.</div>}
          {storieAttive.map(r => <Miniatura key={r.id} r={r} sotto={`Sparisce tra ${ore(r.scade_il!)}`} />)}

          <div style={{ marginTop: 22 }}><Etichetta>Post in home ({post.length})</Etichetta></div>
          {post.length === 0 && <div style={{ color: C.t3, fontSize: 13, marginTop: 8 }}>Nessun post. Nell'app compare quello più recente.</div>}
          {post.map((r, i) => <Miniatura key={r.id} r={r} sotto={i === 0 ? "Visibile nella home (ultimo)" : "Archiviato"} />)}

          {storieScadute.length > 0 && (
            <>
              <div style={{ marginTop: 22 }}><Etichetta>Storie scadute</Etichetta></div>
              {storieScadute.slice(0, 5).map(r => <Miniatura key={r.id} r={r} sotto="Non più visibile" />)}
            </>
          )}
        </>
      )}

      {nuovo && <FoglioNuovo tipo={nuovo} onClose={() => setNuovo(null)} onSalvato={() => { setNuovo(null); dici("Pubblicato nell'app"); carica(); }} />}
      <Toast msg={toast} />
    </Pagina>
  );
}
