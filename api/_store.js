// Archivio file su Vercel Blob (nessun database): il contenuto del sito e le foto caricate dal manager.
// Funziona sia con uno store Blob "public" sia "private": si prova prima uno, poi l'altro, e si ricorda
// quello che funziona. Le foto non vengono mai servite direttamente dallo store ma da /api/photo,
// così non dipende dal tipo di store scelto.
import { get, put } from "@vercel/blob";

let knownAccess = null;

function accessOrder() {
  return knownAccess ? [knownAccess] : ["public", "private"];
}

// Con il tipo sbagliato di store (public/private) la libreria dà un errore: qualunque errore del primo
// tentativo fa provare l'altro tipo. Se falliscono entrambi, si propaga l'ultimo.
function isAccessMismatch() {
  return true;
}

export async function readBlob(pathname) {
  let lastError = null;
  for (const access of accessOrder()) {
    try {
      const result = await get(pathname, { access, useCache: false });
      if (result && result.statusCode === 200) {
        knownAccess = access;
        const buffer = Buffer.from(await new Response(result.stream).arrayBuffer());
        return { buffer, contentType: result.blob.contentType };
      }
    } catch (err) {
      if (!isAccessMismatch(err)) throw err;
      lastError = err;
    }
  }
  if (lastError) throw lastError;
  return null;
}

export async function writeBlob(pathname, body, contentType) {
  let lastError = null;
  for (const access of accessOrder()) {
    try {
      const result = await put(pathname, body, {
        access,
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
      });
      knownAccess = access;
      return result;
    } catch (err) {
      if (!isAccessMismatch(err)) throw err;
      lastError = err;
    }
  }
  throw lastError;
}

export const CONTENT_PATH = "site/content.json";
export const photoPath = (id) => `site/img/${id}.jpg`;
