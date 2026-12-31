/**
 * BEATCAVE STUDIO — Piccole funzioni di rete condivise (gestionale)
 * File: src/beatcaveApi.ts
 *
 * Servono a Richieste, Pacchetti e App per parlare col database
 * e per mandare le notifiche push ai clienti.
 */

export const BASE = "https://lpznonwpofwywtvikgfm.supabase.co/rest/v1";
const KEY = "sb_publishable_BGd9aD4jqt6K6txVpDCifA_C-IvCaP_";
const H: Record<string, string> = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=representation" };

/** Chiamata generica al database (restituisce le righe già lette) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function req(path: string, options?: RequestInit): Promise<any> {
  const res = await fetch(`${BASE}${path}`, { ...options, headers: { ...H, ...((options?.headers as Record<string, string>) ?? {}) } });
  if (!res.ok) throw new Error(await res.text());
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/** Quante richieste aspettano una risposta (per il pallino rosso) */
export async function contaRichiesteInAttesa(): Promise<number> {
  try {
    const rows = await req("/richieste?stato=eq.in_attesa&select=id");
    return Array.isArray(rows) ? rows.length : 0;
  } catch { return 0; }
}

/** Notifica push al telefono di un cliente (non blocca mai il resto se fallisce) */
export async function notificaCliente(userId: string, title: string, body: string): Promise<void> {
  try {
    const tokens = await req(`/fcm_tokens?user_id=eq.${userId}&tipo=eq.cliente`);
    for (const t of tokens ?? []) {
      await fetch("/.netlify/functions/send-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: t.token, title, body }),
      });
    }
  } catch { /* silenzioso */ }
}
