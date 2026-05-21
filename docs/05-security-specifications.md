# Security Specifications — Nexus Treasure Hunt

## Obiettivi di Sicurezza

Questa piattaforma ha due superfici di attacco distinte da proteggere:

1. **Integrità del gioco**: prevenire che un utente raggiunga step successivi senza rispondere correttamente agli enigmi.
2. **Opacità della piattaforma**: prevenire che l'ispezione della piattaforma riveli lo stack tecnologico, le metodologie di sviluppo, o il contenuto degli step non ancora raggiunti.

---

## Parte A — Integrità del Gioco (Prevenzione Bypass Password)

### A.1 Modello di Minaccia

| Vettore di attacco | Descrizione |
|---|---|
| Ispezione del bundle JavaScript | L'attaccante cerca la password o la logica di validazione nel codice JS scaricato |
| Manipolazione del cookie/token | L'attaccante modifica il cookie di progressione per saltare step |
| Brute force | L'attaccante prova sistematicamente combinazioni di password |
| Replay attack | L'attaccante riusa un vecchio token valido |
| Path traversal | L'attaccante accede direttamente all'URL di uno step avanzato |
| CSRF | Un sito terzo induce il browser a inviare richieste API |
| Timing attack | L'attaccante misura il tempo di risposta per inferire se la password è parzialmente corretta |
| Source map leak | L'attaccante scarica le source map e legge il codice sorgente non minimizzato |

### A.2 Mitigazioni

#### A.2.1 — Zero logica di validazione nel client

**Requisito**: nessun hash, nessuna password, nessuna funzione di confronto deve esistere nel bundle JavaScript servito al browser.

**Implementazione**:
- La validazione avviene esclusivamente in `src/app/api/validate/route.ts` (Route Handler Next.js, eseguito solo server-side).
- Il file è in `app/api/` — Next.js garantisce che il codice in Route Handlers non venga incluso nel bundle client.
- Non usare mai `"use client"` in nessun file che importi `lib/steps.ts` o `lib/hash.ts`.
- Audit pre-deploy: verificare con `next build --analyze` che `argon2` e i moduli di config non appaiano nel bundle client.

#### A.2.2 — Protezione del cookie di progressione

**Requisito**: il token JWT non deve essere leggibile o modificabile dal JavaScript client.

**Implementazione**:
- Cookie impostato con flag `HttpOnly` — inaccessibile da `document.cookie` o `localStorage`.
- Flag `Secure` — mai trasmesso in chiaro.
- Flag `SameSite=Strict` — non inviato in richieste cross-site (protezione CSRF).
- Il JWT è firmato con `HS256` usando un secret di 256 bit (32 byte) generato con `crypto.getRandomValues()`.
- Il payload include `fp` (fingerprint): hash SHA-256 troncato di `IP + User-Agent`. Una richiesta con token valido ma fingerprint diverso viene rifiutata. Questo limita la cedibilità del token.

**Generazione secret**:
```bash
# Eseguire localmente, output → STEPS_CONFIG.jwtSecret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### A.2.3 — Rate Limiting

**Requisito**: limitare i tentativi di risposta per prevenire brute force.

**Implementazione con Upstash Redis + `@upstash/ratelimit`**:

| Finestra | Limite | Scope |
|---|---|---|
| Sliding 60s | 5 tentativi | Per IP |
| Sliding 60s | 10 tentativi | Per sessionId (JWT sub) |
| Sliding 10min | 20 tentativi | Per IP |

Se uno dei due limiti (IP o sessionId) viene superato, la risposta è `429` con `Retry-After`.

**Escalation esponenziale** (gestita lato server):
- Dopo 5 fallimenti: blocco 60 secondi
- Dopo 10 fallimenti: blocco 5 minuti  
- Dopo 20 fallimenti: blocco 1 ora

Il contatore viene resettato al successo.

**Implementazione**:
```typescript
// lib/ratelimit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

export const rateLimitByIp = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  prefix: "rl:ip",
});

export const rateLimitBySession = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  prefix: "rl:session",
});
```

#### A.2.4 — Hashing Password con Argon2id

**Requisito**: le password degli step devono essere memorizzate come hash irreversibili, resistenti ad attacchi dizionario e timing attack.

**Algoritmo**: `argon2id` (raccomandato da OWASP per nuove applicazioni).

**Parametri**:
```typescript
{
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB — resistenza GPU
  timeCost: 3,        // 3 iterazioni
  parallelism: 4,     // 4 thread
}
```

**Confronto**:
```typescript
// Corretto — timing-safe garantito internamente da argon2.verify()
const isValid = await argon2.verify(storedHash, userInput.trim());
```

`argon2.verify()` è intrinsecamente timing-safe: il tempo di esecuzione dipende dai parametri dell'hash, non dal risultato del confronto.

#### A.2.5 — Protezione Path Traversal (Step Jumping)

**Requisito**: un utente con token step 2 non deve poter accedere alla pagina step 5.

**Implementazione** (Middleware Next.js):
```typescript
// src/middleware.ts
export async function middleware(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;
  const pathname = request.nextUrl.pathname;

  // Estrai step richiesto dall'URL
  const match = pathname.match(/^\/step\/(\d+)/);
  const requestedStep = match ? parseInt(match[1]) : null;
  const isReveal = pathname === "/reveal";

  if (!token) return NextResponse.redirect(new URL("/", request.url));

  const payload = await verifyJWT(token);
  if (!payload) return NextResponse.redirect(new URL("/", request.url));

  // Verifica fingerprint
  const fp = computeFingerprint(request);
  if (payload.fp !== fp) return NextResponse.redirect(new URL("/", request.url));

  // Verifica step
  if (requestedStep !== null && payload.step !== requestedStep) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Verifica accesso reveal
  if (isReveal && !payload.isReveal) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}
```

Il middleware confronta l'exact step — non `>=` — per garantire che l'utente non possa "usare" un token avanzato per accedere a step intermedi già superati (percorso è sempre in avanti).

Il middleware deve coprire anche `/api/attachment/[stepId]`:
```typescript
// Aggiunta al matcher
export const config = {
  matcher: ["/step/:path*", "/reveal", "/api/attachment/:path*"],
};
```
Per gli allegati, la verifica è `token.step >= stepId` (non exact) — chi ha superato uno step può riaccedere al suo PDF in un secondo momento.

#### A.2.6 — Prevenzione Replay Attack

**Requisito**: un token già usato per sbloccare uno step non deve essere riusabile.

**Implementazione**: al momento dell'emissione di un nuovo token (step+1), il `jti` del token precedente viene inserito in una blacklist Redis con TTL pari al `jwtTtlSeconds` originale.

```typescript
// Al successo in /api/validate:
await redis.set(`jti:${oldJti}`, "revoked", { ex: jwtTtlSeconds });

// In verifyJWT():
const isRevoked = await redis.exists(`jti:${payload.jti}`);
if (isRevoked) return null;
```

---

## Parte B — Opacità della Piattaforma (Methodology Concealment)

### B.1 Modello di Minaccia

| Vettore | Descrizione |
|---|---|
| Bundle analysis | L'attaccante scarica il JS e identifica framework, librerie, versioni |
| Source map download | L'attaccante accede alle source map e legge codice sorgente originale |
| HTTP header fingerprinting | L'attaccante legge gli header HTTP per identificare server, framework, hosting |
| DOM inspection | L'attaccante ispeziona il DOM per classi CSS, attributi `data-*`, commenti HTML identificativi |
| Network inspection | L'attaccante analizza il pattern delle richieste di rete (nomi endpoint, timing, payload) |
| Dependency fingerprinting | L'attaccante identifica librerie da nomi di funzioni, strutture di oggetti nel bundle |
| robots.txt / sitemap.xml | L'attaccante legge file standard che rivelano struttura |
| Error pages | L'attaccante provoca errori per leggere stack trace o messaggi verbose |
| File discovery | L'attaccante prova path comuni (/.env, /package.json, /_next/static/...) |
| **PDF metadata** | L'attaccante apre il PDF e legge i metadati (autore, software di creazione, azienda, data) |
| **YouTube channel attribution** | L'attaccante risale al canale YouTube del video e identifica il brand prima del reveal |
| **PDF direct URL** | L'attaccante indovina o bruteforza il path del PDF per scaricarlo senza autenticazione |

### B.2 Mitigazioni

#### B.2.1 — Disabilitazione Source Maps in Produzione

```typescript
// next.config.ts
const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
};
```

Verifica post-build: nessun file `.map` deve essere presente in `.next/static/` o accessibile via HTTP in produzione.

```bash
# Verifica locale dopo build
find .next/static -name "*.map" | wc -l
# Deve restituire 0
```

#### B.2.2 — Rimozione Header Identificativi

Headers da rimuovere o modificare:

| Header | Azione | Motivazione |
|---|---|---|
| `X-Powered-By` | Rimosso da `poweredByHeader: false` in next.config.ts | Rivela Next.js |
| `Server` | Rimosso dal proxy Vercel (configurabile via `vercel.json`) | Rivela il server |
| `X-Vercel-Id` | Non eliminabile su Vercel — accettabile (non rivela lo stack app) | - |

Headers di sicurezza da **aggiungere** (configurati in `next.config.ts`):

```typescript
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",  // 'unsafe-inline' necessario per Next.js inline scripts
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];
```

#### B.2.3 — Obfuscazione Bundle JavaScript

Il build standard di Next.js applica minificazione (Terser). Per aumentare l'obfuscazione:

```typescript
// next.config.ts
const nextConfig: NextConfig = {
  webpack: (config, { dev }) => {
    if (!dev) {
      // Abilita mangling delle proprietà (aggressivo)
      config.optimization.minimizer[0].options.terserOptions = {
        compress: { passes: 2 },
        mangle: { properties: { regex: /^_/ } }, // Mangle proprietà private
        output: { comments: false },
      };
    }
    return config;
  },
};
```

Nessun commento deve rimanere nel bundle produzione. Verificare con analisi del bundle che nomi di file interni, path di moduli, e nomi di variabili significativi siano mangled.

#### B.2.4 — Pulizia del DOM

- Nessuna classe CSS identificativa di framework (no `_app`, no `__next`, nessun prefisso di libreria).
- Usare CSS Modules con `localIdentName` personalizzato in produzione:

```typescript
// next.config.ts
css: {
  modules: {
    localIdentName: dev ? "[local]__[hash:base64:5]" : "[hash:base64:8]",
  },
}
```

In produzione, le classi CSS sono hash opachi tipo `Xk3mP9qR`.

- Nessun attributo `data-testid`, `data-cy`, o simili in produzione.
- Nessun commento HTML nel JSX.
- Il `<head>` non deve contenere tag `<meta name="generator">`.

#### B.2.5 — Endpoint e Struttura URL Opachi

- Gli endpoint API usano nomi generici (`/api/validate`, `/api/content`) senza prefissi identificativi di framework.
- La struttura degli step usa `/step/[token]` dove il token è il JWT stesso — non un numero intero progressivo. Questo nasconde il numero totale di step e la struttura della progressione.

> Nota implementativa: il token JWT (urlsafe base64) nell'URL potrebbe sembrare eccessivo. Un'alternativa è usare un `opaque_id` opaco (UUID) mappato lato server. La scelta dipende da preferenze architetturali — entrambe le opzioni sono sicure.

#### B.2.6 — File Discovery Prevention

`vercel.json` (o equivalente configurazione server) deve bloccare l'accesso a:

```json
{
  "routes": [
    {
      "src": "/(\\..+|package\\.json|tsconfig\\.json|\\.env.*)",
      "status": 404
    }
  ]
}
```

Il file `robots.txt` deve essere minimalista e non rivelare struttura:

```
User-agent: *
Disallow: /
```

Nessun `sitemap.xml`.

#### B.2.7 — Error Pages Custom

Le pagine `not-found.tsx` e `error.tsx` di Next.js devono mostrare messaggi criptici coerenti con il tema, senza alcun riferimento tecnico:

```
ACCESSO NON AUTORIZZATO.
IL PERCORSO CHE CERCHI NON ESISTE.
```

Nessun codice di errore HTTP esposto nell'interfaccia.

#### B.2.8 — Log e Debug

- `console.log`, `console.debug`, `console.error` devono essere rimossi o disabilitati in produzione.
- Usare una soluzione di logging server-side (Vercel Logs, o servizio esterno) per errori interni, mai esposti al client.
- La strumentazione PostHog non deve esporre informazioni sulla struttura dell'app o sulle password degli step.

#### B.2.9 — Allegati PDF: Strip Metadati

**Rischio**: i PDF generati con software comuni (Word, Figma, Adobe) incorporano automaticamente nei metadati: nome dell'autore, nome dell'azienda, software di creazione con versione, data di creazione/modifica. Questi metadati sono visibili a chiunque apra il pannello "Proprietà documento" nel browser.

**Mitigazione**: strippare tutti i metadati prima di servire il file. Questo avviene server-side in `/api/attachment/[stepId]`, usando la libreria `pdf-lib`:

```typescript
import { PDFDocument } from "pdf-lib";

async function stripPdfMetadata(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);

  // Rimuovi tutti i metadati identificativi
  pdfDoc.setTitle("");
  pdfDoc.setAuthor("");
  pdfDoc.setSubject("");
  pdfDoc.setKeywords([]);
  pdfDoc.setProducer("");
  pdfDoc.setCreator("");
  pdfDoc.setCreationDate(new Date(0)); // Epoch — data non identificativa
  pdfDoc.setModificationDate(new Date(0));

  return pdfDoc.save();
}
```

Questo processo avviene ad ogni richiesta (il risultato può essere cachato in memoria al cold start per performance). Il file originale su disco non viene modificato.

**Verifica**: dopo l'implementazione, aprire il PDF nel browser e controllare le Proprietà documento — tutti i campi devono essere vuoti o non identificativi.

#### B.2.10 — Video YouTube: Prevenzione Brand Attribution

**Rischio**: un video YouTube è pubblicamente associato a un canale. Se il canale è intestato a NexusAI (o contiene video che rivelano il brand), chiunque clicchi sul profilo del canale scopre l'identità del brand prima del reveal.

**Mitigazioni**, in ordine di efficacia:

| Opzione | Protezione | Complessità |
|---|---|---|
| **Account YouTube anonimo** (raccomandato) | Il canale non ha nome, logo, o altri video riconducibili a NexusAI. Nessun link alla pagina del prodotto. | Bassa — basta creare un account dedicato |
| **Vimeo con privacy "unlisted"** | Il video non è trovabile via ricerca, il profilo Vimeo è generico | Media — richiede account Vimeo |
| **Self-hosting video** | Nessuna piattaforma esterna, controllo totale | Alta — richiede storage, player custom, CDN |

**Raccomandazione**: account YouTube anonimo con nome neutro/criptico (es. "Segnale_07" o simile). Il canale deve avere zero video pubblici oltre a quelli della campagna, zero descrizione identificativa, zero link esterni.

**Parametri embed YouTube per privacy massimale**:
```
https://www.youtube-nocookie.com/embed/{videoId}?
  rel=0          // Nessun video correlato a fine video
  &modestbranding=1  // Rimuove logo YouTube in-player (dove supportato)
  &controls=1    // Mantieni i controlli (accessibilità)
  &autoplay=0    // No autoplay
```

Usare il dominio `youtube-nocookie.com` invece di `youtube.com` — non traccia i cookie degli utenti prima del consenso.

---

## C — Checklist di Audit Pre-Deploy

Eseguire prima di ogni deploy in produzione:

### C.1 Bundle Audit

```bash
# Verifica assenza source maps
find .next -name "*.map" | wc -l   # → 0

# Analisi bundle (visiva)
ANALYZE=true next build

# Verifica assenza argon2 nel bundle client
grep -r "argon2" .next/static/ || echo "OK — argon2 non nel client bundle"

# Verifica assenza password/hash nel bundle client
grep -r "argon2id" .next/static/ || echo "OK"
grep -r "passwordHash" .next/static/ || echo "OK"
```

### C.2 HTTP Header Audit

```bash
# Dopo deploy, verificare headers con curl
curl -sI https://<domain>/ | grep -iE "x-powered-by|server|x-aspnet"
# → nessun output (nessun header rivelatore)

# Verificare headers di sicurezza
curl -sI https://<domain>/ | grep -iE "content-security-policy|strict-transport|x-frame"
# → tutti presenti
```

### C.3 Endpoint Audit

```bash
# Step jump — deve redirectare a /
curl -s -o /dev/null -w "%{http_code}" https://<domain>/step/999
# → 307 o 302 verso /

# File sensibili — devono dare 404
curl -s -o /dev/null -w "%{http_code}" https://<domain>/package.json
curl -s -o /dev/null -w "%{http_code}" https://<domain>/.env
# → 404

# Source maps — devono dare 404
curl -s -o /dev/null -w "%{http_code}" "https://<domain>/_next/static/chunks/main.js.map"
# → 404
```

### C.4 Rate Limit Audit

```bash
# 6 tentativi rapidi sullo stesso endpoint
for i in {1..6}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -X POST https://<domain>/api/validate \
    -H "Content-Type: application/json" \
    -d '{"answer":"test"}'
done
# → 200 200 200 200 200 429
```

---

## D — Gestione degli Incidenti

### D.1 Se una password viene scoperta/diffusa

1. Cambiare immediatamente la password dello step compromesso (ri-generare hash + aggiornare `STEPS_CONFIG` in Vercel).
2. Non cambiare il `jwtSecret` — invalidare tutti i token attivi non è necessario se solo la password è trapelata.
3. Opzionalmente: aumentare temporaneamente il rate limiting per quello step.

### D.2 Se il `jwtSecret` viene compromesso

1. Ruotare immediatamente il `jwtSecret` in Vercel — tutti i token esistenti saranno invalidati.
2. Gli utenti in corso devono ricominciare dall'inizio (effetto collaterale accettabile).
3. Investigare il vettore di compromissione (accesso non autorizzato a Vercel, leak in log, ecc.).

### D.3 Se lo stack viene identificato pubblicamente

La scoperta dello stack non è di per sé un incidente di sicurezza. La piattaforma rimane sicura anche se si sa che usa Next.js — le difese non dipendono dall'oscurità dello stack, ma dalla correttezza dell'implementazione. L'opacità è un obiettivo secondario (UX del mistero), non un pilastro di sicurezza.
