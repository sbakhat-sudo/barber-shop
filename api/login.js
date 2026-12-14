// Controlla la password del manager (usata all'ingresso nell'Area manager).
import { requireManager } from "./_auth.js";

export default async function handler(req, res) {
  if (!(await requireManager(req, res))) return;
  res.status(200).json({ ok: true });
}
