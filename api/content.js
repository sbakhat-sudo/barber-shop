// Contenuto pubblicato del sito: lo leggono tutti i visitatori (PC e telefono) all'apertura.
import { CONTENT_PATH, readBlob } from "./_store.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method" });
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  try {
    const file = await readBlob(CONTENT_PATH);
    if (!file) {
      res.status(404).json({ error: "empty" });
      return;
    }
    res.status(200).setHeader("Content-Type", "application/json; charset=utf-8");
    res.send(file.buffer);
  } catch {
    // Archivio non collegato o non raggiungibile: il sito mostra i contenuti di default.
    res.status(503).json({ error: "storage" });
  }
}
