// La password del manager sta SOLO nella variabile d'ambiente MANAGER_PASSWORD su Vercel:
// non è nel codice né nel repository. Il confronto avviene sul server.
import { createHash, timingSafeEqual } from "node:crypto";

export function isConfigured() {
  return typeof process.env.MANAGER_PASSWORD === "string" && process.env.MANAGER_PASSWORD.length > 0;
}

export function isManager(password) {
  if (!isConfigured() || typeof password !== "string") return false;
  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(process.env.MANAGER_PASSWORD).digest();
  return timingSafeEqual(a, b);
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Risponde 405/503/401 se la richiesta non è valida; ritorna true solo se il chiamante è il manager.
export async function requireManager(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method" });
    return false;
  }
  if (!isConfigured()) {
    res.status(503).json({ error: "not_configured" });
    return false;
  }
  const password = req.body && req.body.password;
  if (!isManager(password)) {
    await sleep(600); // rallenta i tentativi a vuoto
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return true;
}
