// Carica una foto scelta dal manager (già ridimensionata dal browser in JPEG) e ne restituisce l'indirizzo.
import { randomUUID } from "node:crypto";
import { requireManager } from "./_auth.js";
import { photoPath, writeBlob } from "./_store.js";

const MAX_BYTES = 3 * 1024 * 1024;
const DATA_URL = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/;

export default async function handler(req, res) {
  if (!(await requireManager(req, res))) return;
  const dataUrl = req.body && req.body.dataUrl;
  const match = typeof dataUrl === "string" ? DATA_URL.exec(dataUrl) : null;
  if (!match) {
    res.status(400).json({ error: "invalid" });
    return;
  }
  const bytes = Buffer.from(match[1], "base64");
  const looksLikeJpeg = bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!looksLikeJpeg) {
    res.status(400).json({ error: "invalid" });
    return;
  }
  if (bytes.length > MAX_BYTES) {
    res.status(413).json({ error: "too_large" });
    return;
  }
  const id = randomUUID();
  try {
    await writeBlob(photoPath(id), bytes, "image/jpeg");
    res.status(200).json({ ok: true, url: `/api/photo?id=${id}` });
  } catch {
    res.status(503).json({ error: "storage" });
  }
}
