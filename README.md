# Daoudi Barber Shop — sito web

Sito statico (HTML/CSS/JS, nessuna build necessaria) per il barbershop Daoudi, basato sul design
originale fornito (`Design sito barbershop italiano.zip`).

## File

- `index.html` — struttura della pagina (hero, servizi, team, galleria, contatti/prenotazione, recensioni, orari)
- `style.css` — stile moderno (tema scuro), animazioni scroll-reveal, hover, layout responsive
- `script.js` — dati del sito, rendering dinamico, menu mobile, area manager
- `img/` — foto di default (placeholder finché non carichi le tue, vedi sotto)

## Come vederlo in locale

Apri `index.html` con un server statico qualsiasi, ad esempio con Node:

```bash
npx http-server . -p 8099 -c-1
```

poi vai su `http://localhost:8099`.

(Aprire il file direttamente con doppio click può funzionare, ma alcuni browser bloccano `fetch`/font;
un piccolo server locale evita sorprese.)

## Prenotazioni

Niente modulo da compilare: nella sezione "Prenota il tuo posto" ci sono tre riquadri
**Chiama ora**, **WhatsApp** e **Dove siamo** che aprono direttamente l'app giusta
con il numero/indirizzo del negozio.

## Area manager (modifica contenuti dal sito)

Nel footer, il simbolo **©** è l'ingresso nascosto: cliccandolo si inserisce la password e si entra
in modalità modifica (testo hero, servizi e prezzi, team, foto, recensioni, orari, contatti).
**"Salva modifiche" pubblica da solo**: le modifiche compaiono subito per tutti, PC e telefono.
Nessun token, nessun passaggio in più.

Come funziona (nessun database): piccole funzioni Vercel in `api/` salvano il contenuto e le foto
in **Vercel Blob**; il sito li legge all'apertura. La password si controlla sul server.

### Configurazione su Vercel (una sola volta)

1. Progetto → **Storage** → *Create* → **Blob** → collegalo al progetto (crea da solo la variabile `BLOB_READ_WRITE_TOKEN`).
2. Progetto → **Settings → Environment Variables** → aggiungi `MANAGER_PASSWORD` con la password scelta (Production).
3. **Deployments → Redeploy** per applicare le variabili.
4. Progetto → **Settings → Deployment Protection** → *Vercel Authentication* disattivata, altrimenti i clienti non vedono il sito.

La password non è nel codice né nel repository: per cambiarla basta cambiare la variabile e rifare il deploy.
Il server accetta solo testi e foto JPEG caricate dal manager, mai HTML o link a foto esterne.

## Foto da aggiungere

Metti le immagini in `img/` con questi nomi esatti (il sito le mostra automaticamente appena presenti,
finché mancano resta visibile un placeholder col segnaposto). In alternativa puoi caricarle
direttamente dall'Area manager (vengono salvate sul server e le vedono tutti).

- `img/hero.jpg` — foto interno del locale (sfondo della prima sezione)
- `img/team-1.jpg`, `img/team-2.jpg`, `img/team-3.jpg` — foto dei tre barbieri
- `img/gal-1.jpg` … `img/gal-6.jpg` — foto galleria

## Cosa personalizzare nel codice

- Testi hero, servizi/prezzi, team, recensioni, orari, contatti → `script.js`, oggetto `DEFAULTS`
- Numero di telefono/WhatsApp ed email → `script.js`, oggetto `DEFAULTS.contact`
  (aggiornano automaticamente tutti i pulsanti "Chiama", "Email", "WhatsApp" del sito)

## Pubblicazione online

Essendo file statici, puoi pubblicarlo gratis su Netlify, Vercel o GitHub Pages trascinando
la cartella, oppure caricarlo su un hosting tradizionale via FTP.
