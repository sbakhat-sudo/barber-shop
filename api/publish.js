// "Salva modifiche" dell'Area manager: salva il contenuto sul server, visibile subito a tutti.
import { requireManager } from "./_auth.js";
import { sanitizeContent } from "./_sanitize.js";
import { CONTENT_PATH, writeBlob } from "./_store.js";

export default async function handler(req, res) {
  if (!(await requireManager(req, res))) return;
  const content = sanitizeContent(req.body && req.body.content);
  if (!content) {
    res.status(400).json({ error: "invalid" });
    return;
  }
  try {
    await writeBlob(CONTENT_PATH, JSON.stringify(content), "application/json");
    res.status(200).json({ ok: true, updatedAt: content.updatedAt });
  } catch {
    res.status(503).json({ error: "storage" });
  }
}
