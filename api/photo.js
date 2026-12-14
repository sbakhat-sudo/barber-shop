// Serve una foto caricata dal manager. L'id è unico per ogni foto, quindi può restare in cache a lungo.
import { photoPath, readBlob } from "./_store.js";

const ID = /^[a-f0-9-]{36}$/;

export default async function handler(req, res) {
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (req.method !== "GET" || !ID.test(id)) {
    res.status(400).end();
    return;
  }
  try {
    const file = await readBlob(photoPath(id));
    if (!file) {
      res.status(404).end();
      return;
    }
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.status(200).send(file.buffer);
  } catch {
    res.status(503).end();
  }
}
