// Il server non si fida di quello che arriva: tiene solo i campi previsti, con tipo e lunghezza controllati.
// Anche se la password trapelasse, non si possono salvare HTML, script o indirizzi di foto esterni.
const str = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);

const UPLOADED_PHOTO = /^\/api\/photo\?id=[a-f0-9-]{36}$/;
const BUNDLED_PHOTO = /^img\/[\w.-]+$/;

function uploadedPhoto(value) {
  return typeof value === "string" && UPLOADED_PHOTO.test(value) ? value : null;
}

function bundledPhoto(value) {
  return typeof value === "string" && BUNDLED_PHOTO.test(value) ? value : "";
}

export function sanitizeContent(input) {
  if (!input || typeof input !== "object") return null;
  const c = input;
  return {
    hero: { title: str(c.hero && c.hero.title, 200), subtitle: str(c.hero && c.hero.subtitle, 600) },
    contact: {
      address: str(c.contact && c.contact.address, 200),
      phone: str(c.contact && c.contact.phone, 40),
      email: str(c.contact && c.contact.email, 120),
    },
    services: list(c.services, 60).map((s) => ({ name: str(s && s.name, 80), desc: str(s && s.desc, 200), price: str(s && s.price, 20) })),
    team: list(c.team, 30).map((t, i) => ({
      id: str(t && t.id, 40) || `team-${i + 1}`,
      name: str(t && t.name, 80),
      role: str(t && t.role, 80),
      photoDefault: bundledPhoto(t && t.photoDefault),
      photo: uploadedPhoto(t && t.photo),
    })),
    gallery: list(c.gallery, 60).map((g, i) => ({
      id: str(g && g.id, 40) || `gal-${i + 1}`,
      photoDefault: bundledPhoto(g && g.photoDefault),
      photo: uploadedPhoto(g && g.photo),
    })),
    reviews: list(c.reviews, 60).map((r) => ({ name: str(r && r.name, 60), stars: str(r && r.stars, 10), text: str(r && r.text, 600) })),
    hours: list(c.hours, 7).map((h) => ({ day: str(h && h.day, 20), time: str(h && h.time, 40) })),
    heroPhoto: uploadedPhoto(c.heroPhoto),
    counter: Number.isInteger(c.counter) && c.counter > 0 && c.counter < 100000 ? c.counter : 1,
    updatedAt: new Date().toISOString(),
  };
}
