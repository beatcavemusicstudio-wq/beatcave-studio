/**
 * BEATCAVE STUDIO — Netlify Function: upload-audio
 * File: netlify/functions/upload-audio.js
 *
 * Cosa fa: l'app le dice "voglio caricare questo file", lei risponde con un
 * indirizzo temporaneo (valido 10 minuti) a cui il telefono manda il file
 * DIRETTAMENTE su Cloudflare R2. Così non ci sono limiti di peso del server.
 *
 * Chiavi: NON sono scritte nel codice. Vengono lette da Netlify
 * (Site configuration > Environment variables):
 *   R2_ACCESS_KEY_ID      e      R2_SECRET_ACCESS_KEY
 * Se mancano, la funzione lo dice chiaramente invece di fallire in silenzio.
 */
const crypto = require("crypto");

const R2_ENDPOINT = process.env.R2_ENDPOINT          || "https://5152ba61567f02cdbb439af3630b10b4.r2.cloudflarestorage.com";
const R2_BUCKET   = process.env.R2_BUCKET            || "beatcave-audio";
const R2_ACCESS   = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET   = process.env.R2_SECRET_ACCESS_KEY;

const hmac = (key, data) => crypto.createHmac("sha256", key).update(data).digest();
const sha256hex = (data) => crypto.createHash("sha256").update(data).digest("hex");

// Codifica "alla Amazon" (anche ! ' ( ) * vanno codificati)
const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

/** Crea l'indirizzo temporaneo di caricamento (firma SigV4 nell'indirizzo) */
function creaUrlFirmato(path, now = new Date(), scadenzaSec = 600) {
  const pad = (n) => String(n).padStart(2, "0");
  const shortDate = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}`;
  const amzDate = `${shortDate}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const region = "auto", service = "s3";
  const host = R2_ENDPOINT.replace("https://", "");
  const scope = `${shortDate}/${region}/${service}/aws4_request`;

  const canonicalPath = "/" + [R2_BUCKET, ...path.split("/")].map(enc).join("/");

  const query = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${R2_ACCESS}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(scadenzaSec),
    "X-Amz-SignedHeaders": "host",
  };
  const canonicalQuery = Object.keys(query).sort().map((k) => `${enc(k)}=${enc(query[k])}`).join("&");

  const canonicalRequest = ["PUT", canonicalPath, canonicalQuery, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256hex(canonicalRequest)].join("\n");

  const kSigning = hmac(hmac(hmac(hmac(`AWS4${R2_SECRET}`, shortDate), region), service), "aws4_request");
  const signature = hmac(kSigning, toSign).toString("hex");

  return `${R2_ENDPOINT}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

exports.creaUrlFirmato = creaUrlFirmato; // usato solo per i test

exports.handler = async (event) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers: cors, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: cors, body: JSON.stringify({ error: "Metodo non consentito" }) };

  if (!R2_ACCESS || !R2_SECRET) {
    return { statusCode: 500, headers: cors, body: JSON.stringify({ error: "Chiavi R2 non configurate su Netlify (R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY)" }) };
  }

  try {
    const { path } = JSON.parse(event.body || "{}");
    if (!path || typeof path !== "string") return { statusCode: 400, headers: cors, body: JSON.stringify({ error: "path mancante" }) };
    if (path.includes("..") || path.startsWith("/")) return { statusCode: 400, headers: cors, body: JSON.stringify({ error: "path non valido" }) };

    return { statusCode: 200, headers: cors, body: JSON.stringify({ presignedUrl: creaUrlFirmato(path) }) };
  } catch (e) {
    return { statusCode: 500, headers: cors, body: JSON.stringify({ error: e.message }) };
  }
};
