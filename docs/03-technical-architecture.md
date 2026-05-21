# Technical Architecture — Nexus Treasure Hunt

## 1. Stack Tecnologico

### 1.1 Scelte Principali

| Layer | Tecnologia | Motivazione |
|---|---|---|
| Framework | **Next.js 14** (App Router) | SSR nativo, API Routes integrate, bundle ottimizzato, hosting Vercel-ready |
| Linguaggio | **TypeScript 5** | Type safety, refactoring sicuro |
| Styling | **CSS Modules** + variabili CSS custom | Zero dipendenze esterne identificabili, controllo totale |
| Hashing password | **argon2** (Node.js binding) | Standard de-facto per password hashing, timing-safe |
| JWT | **jose** (libreria pura TypeScript) | No dipendenze native, compatibile con Edge Runtime |
| Strip metadati PDF | **pdf-lib** | Rimozione metadati identificativi dai PDF allegati prima di servirli |
| Rate limiting | **upstash/ratelimit** + Redis (Upstash) | Persistente tra deploy/istanze, gratuito per volumi campagna |
| Analytics | **Plausible** (self-hosted o cloud) | Privacy-first, no cookie, GDPR-compliant |
| Deployment | **Vercel** (con configurazioni di hardening) | Deploy immediato, CDN globale, HTTPS automatico |
| Config segreti | **Vercel Environment Variables** | Nessun segreto nel codice o nel repository |

### 1.2 Dipendenze da Evitare

Le seguenti dipendenze sono escluse per prevenire fingerprinting o sovraesposizione:

- Nessuna UI library (MUI, Chakra, shadcn, Radix) — zero classi riconoscibili nel DOM
- Nessun CSS framework (Tailwind, Bootstrap) — nessuna classe utility identificabile
- Nessun `axios` — usare `fetch` nativo
- Nessun ORM — nessun database (la configurazione degli step è in variabili d'ambiente cifrate)
- Nessun `next-auth` o libreria auth di terze parti

---

## 2. Struttura del Repository

```
nexus-treasurehunt/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (metadata, font, overlay scanline)
│   │   ├── page.tsx                  # Step 1 (landing, nessun token richiesto)
│   │   ├── step/
│   │   │   └── [token]/
│   │   │       └── page.tsx          # Step 2..N (token nella route — vedi §4)
│   │   ├── reveal/
│   │   │   └── page.tsx              # Step finale (reveal prodotto)
│   │   └── api/
│   │       ├── validate/
│   │       │   └── route.ts          # POST /api/validate — validazione risposta
│   │       ├── content/
│   │       │   └── route.ts          # GET /api/content — testo enigma per step corrente
│   │       ├── attachment/
│   │       │   └── [stepId]/
│   │       │       └── route.ts      # GET /api/attachment/[stepId] — serve PDF con accesso controllato
│   │       ├── reveal-code/
│   │       │   └── route.ts          # GET /api/reveal-code — codice sconto con logica scarsità
│   │       └── waitlist/
│   │           └── route.ts          # POST /api/waitlist — email quando codici esauriti
│   ├── components/
│   │   ├── BootSequence/
│   │   ├── EnigmaText/
│   │   ├── PasswordInput/
│   │   ├── CountdownTimer/
│   │   ├── GlitchTransition/
│   │   ├── AttachmentViewer/         # Wrapper con sub-componenti PdfViewer e VideoPlayer
│   │   └── RevealSequence/
│   ├── lib/
│   │   ├── auth.ts                   # Firma e verifica JWT
│   │   ├── steps.ts                  # Lettura config step da env vars
│   │   ├── ratelimit.ts              # Wrapper rate limiter
│   │   └── hash.ts                   # Wrapper argon2
│   ├── styles/
│   │   ├── globals.css               # CSS custom properties, reset, scanline
│   │   └── fonts.css                 # @font-face self-hosted JetBrains Mono
│   └── types/
│       └── index.ts                  # Tipi condivisi
├── public/
│   ├── fonts/                        # JetBrains Mono self-hosted
│   └── favicon.ico                   # Favicon neutro (no brand riconoscibile finché reveal)
├── docs/                             # Questa documentazione
├── .env.local                        # Segreti locali (non committato)
├── .env.example                      # Template variabili d'ambiente (senza valori)
├── .gitignore
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## 3. Modello dei Dati

### 3.1 Configurazione degli Step

Non è usato nessun database. La configurazione degli step è interamente in variabili d'ambiente, codificate come JSON base64 per comodità di gestione.

**Variabile d'ambiente**: `STEPS_CONFIG`

**Formato decodificato** (JSON):

```typescript
interface StepConfig {
  id: number;           // Numero dello step (1-based)
  passwordHash: string; // Hash argon2id della password corretta
  contentKey: string;   // Chiave per recuperare il testo dell'enigma (vedi §3.2)
}

interface StepsConfig {
  steps: StepConfig[];
  jwtSecret: string;    // Secret per firma JWT (minimo 256 bit)
  jwtTtlSeconds: number; // TTL token (default: 2592000 = 30 giorni)
}
```

**Esempio** (con hash placeholder):

```json
{
  "steps": [
    {
      "id": 1,
      "passwordHash": "$argon2id$v=19$m=65536,t=3,p=4$...",
      "contentKey": "step_01"
    },
    {
      "id": 2,
      "passwordHash": "$argon2id$v=19$m=65536,t=3,p=4$...",
      "contentKey": "step_02"
    }
  ],
  "jwtSecret": "<256-bit-random-hex>",
  "jwtTtlSeconds": 604800
}
```

Il JSON viene caricato UNA volta al cold start del server e tenuto in memoria. Non è mai esposto via API.

### 3.2 Contenuto degli Enigmi

I testi degli enigmi sono file JSON separati, in una directory `content/` esterna alla `public/` (non servibile direttamente). Vengono letti dal server e serviti tramite l'API `/api/content`.

```
content/
├── step_01.json
├── step_02.json
├── ...
└── attachments/
    ├── step_01.pdf      # PDF allegato (se presente) — servito via /api/attachment/[stepId]
    └── ...              # Solo PDF; i video sono referenziati per ID esterno nel JSON
```

**Formato**:

```typescript
interface StepContent {
  title?: string;        // Titolo criptico opzionale (es. "NODO_01")
  body: string;          // Testo dell'enigma (plain text, max 500 char)
  hint?: string;         // Hint opzionale (mostrato dopo N tentativi falliti — configurabile)
  visualElement?: {      // Elemento visivo opzionale
    type: "ascii" | "image";
    value: string;       // ASCII art string o path immagine in /public
  };
  attachment?: StepAttachment; // Allegato opzionale (vedi sotto)
}

type StepAttachment =
  | {
      type: "pdf";
      label?: string;    // Testo criptico sul pulsante di apertura (es. "ACCEDI AL DOCUMENTO")
      // Il file è in content/attachments/step_NN.pdf
      // Servito da /api/attachment/[stepId] — mai accessibile direttamente
    }
  | {
      type: "video";
      platform: "youtube" | "vimeo";
      videoId: string;   // ID del video (es. "dQw4w9WgXcQ" per YouTube)
      startTime?: number; // Secondo di inizio opzionale
      label?: string;    // Testo introduttivo criptico mostrato sopra il player
    };
```

**Regola**: ogni step può avere al massimo un allegato. Testo dell'enigma e allegato coesistono nella stessa schermata — l'allegato contiene l'elemento che permette di ricavare la password, il testo dell'enigma fornisce il contesto/indizio.
```

### 3.3 Token di Progressione (JWT)

```typescript
interface ProgressToken {
  // Claims standard JWT
  iss: "nexus-th";           // Issuer
  sub: string;               // sessionId (UUID v4 generato lato server al primo accesso)
  iat: number;               // Issued at (Unix timestamp)
  exp: number;               // Expiration (iat + jwtTtlSeconds — default 30 giorni)
  jti: string;               // JWT ID univoco (UUID v4, per prevenire replay)

  // Claims custom
  step: number;              // Prossimo step a cui l'utente ha accesso
  fp: string;                // Fingerprint di sessione (hash di IP + User-Agent, truncato a 8 char)
  completed?: boolean;       // true se l'utente ha completato tutti gli step
}
```

Il token è firmato con `HS256` usando il `jwtSecret` della config.

Il token viene trasmesso come **cookie HttpOnly persistente** (`Max-Age: 2592000` = 30 giorni). Non sessionStorage: chi completa la caccia e riapre il sito dopo giorni vede direttamente il reveal senza rigiocare.

### 3.4 Gestione Scarsità — Redis Counter

```typescript
// Chiavi Redis per la scarsità
const REDIS_KEYS = {
  codesDistributed: "nexus:codes:distributed",        // Counter atomico (INCR)
  codeBySession: (sid: string) => `nexus:code:${sid}`, // Codice assegnato a sessione
};
```

**Flusso distribuzione codice** (eseguito da `/api/reveal-code`):

```
1. Leggi codeBySession per il sessionId corrente
   → Esiste: restituisci il codice già assegnato (idempotente)
   → Non esiste: procedi

2. Leggi codesDistributed (GET)
   → Se >= MAX_CODES: restituisci { exhausted: true }

3. INCR atomico su codesDistributed
   → Se il risultato > MAX_CODES: DECR (race condition — qualcun altro ha preso l'ultimo posto)
      → restituisci { exhausted: true }
   → Se il risultato <= MAX_CODES: procedi

4. Chiama API della piattaforma per generare il codice univoco
   → In caso di errore: DECR il counter (rollback), ritorna 503

5. Salva codeBySession[sessionId] = codice (TTL: 90 giorni)

6. Restituisci { code: "NEXUS-XXXX-XXXX", exhausted: false }
```

Questa logica garantisce che `MAX_CODES` non venga mai superato anche sotto carico concorrente (INCR è atomico in Redis).

---

## 4. Routing e Navigazione

### 4.1 Route Map

| URL | Protezione | Descrizione |
|---|---|---|
| `/` | Nessuna | Step 1 — landing pubblica |
| `/api/content` | Cookie JWT (step ≥ richiesto) | Restituisce il testo dell'enigma |
| `/api/validate` | Cookie JWT (step ≥ richiesto) | Valida la risposta, emette nuovo token |
| `/step/[stepId]` | Middleware verifica cookie JWT | Step 2..N |
| `/reveal` | Middleware verifica cookie JWT (step finale) | Reveal prodotto |
| `/api/*` non mappate | — | 404 generico |

### 4.2 Middleware di Protezione Route

Il file `src/middleware.ts` intercetta tutte le richieste a `/step/*` e `/reveal`:

```typescript
// Pseudocodice — implementazione dettagliata in 05-api-specifications.md
export function middleware(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;

  if (!token) return redirect("/");

  const payload = verifyJWT(token); // Verifica firma e scadenza
  if (!payload) return redirect("/"); // Token invalido o scaduto

  const requestedStep = extractStepFromPath(request.nextUrl.pathname);
  if (payload.step < requestedStep) return redirect("/"); // Tentativo di skip

  return NextResponse.next();
}

export const config = {
  matcher: ["/step/:path*", "/reveal"],
};
```

### 4.3 Navigazione Lato Client

- Non esiste `<Link>` o `router.push()` nel codice client per navigare tra step.
- La navigazione avviene tramite `window.location.assign()` dopo ricezione risposta di successo dall'API.
- Questo previene che React Router state riveli informazioni sulla struttura del percorso.

---

## 5. Flusso di Dati Completo

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                        │
│                                                              │
│  1. Carica pagina step corrente                              │
│  2. Fetcha /api/content (cookie inviato automaticamente)     │
│  3. Mostra testo enigma ricevuto                             │
│  4. Utente inserisce risposta → POST /api/validate           │
│                                                              │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                      NEXT.JS SERVER (Vercel Edge/Node)       │
│                                                              │
│  /api/validate:                                              │
│  1. Legge cookie progress_token                              │
│  2. Verifica JWT (firma, exp, fp fingerprint)                │
│  3. Controlla rate limit (IP + sessionId via Upstash Redis)  │
│  4. Hash dell'input con argon2id                             │
│  5. Confronto timing-safe con hash dello step corrente       │
│  6a. SUCCESSO: emette nuovo JWT (step+1), Set-Cookie HttpOnly│
│  6b. ERRORE: incrementa contatore, risposta generica         │
│                                                              │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
                  Upstash Redis
            (contatori rate limiting)
```

---

## 6. Configurazione Next.js

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disabilita source maps in produzione
  productionBrowserSourceMaps: false,

  // Headers di sicurezza (vedi 04-security-specifications.md per lista completa)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

  // Disabilita header X-Powered-By (Next.js lo fa automaticamente, ma esplicitare)
  poweredByHeader: false,

  // Compressione
  compress: true,

  // Nessun trailing slash
  trailingSlash: false,
};
```

---

## 7. Variabili d'Ambiente

Il file `.env.example` (committato senza valori) deve documentare esattamente le variabili richieste:

```bash
# .env.example

# Configurazione degli step: JSON base64-encoded
# Formato: vedere docs/03-technical-architecture.md §3.1
STEPS_CONFIG=

# Upstash Redis per rate limiting e scarsità
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Scarsità: numero massimo di codici distribuibili
# Modificabile via Vercel UI senza redeploy
MAX_CODES=100

# API della piattaforma per la generazione dei codici sconto
PLATFORM_API_URL=
PLATFORM_API_KEY=

# PostHog Analytics
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# URL base (usato per costruire link di condivisione)
NEXT_PUBLIC_BASE_URL=

# URL della piattaforma (destinazione CTA nel reveal)
NEXT_PUBLIC_PLATFORM_URL=
```

Nessuna variabile prefissata `NEXT_PUBLIC_` deve contenere segreti — è esposta al client. `PLATFORM_API_KEY` è server-side only.

---

## 8. Generazione degli Hash (Script di Utility)

Uno script CLI separato (non incluso nel bundle) genera gli hash per le password degli step:

```typescript
// scripts/generate-hash.ts
// Uso: npx tsx scripts/generate-hash.ts "password-dello-step"
import argon2 from "argon2";

const password = process.argv[2];
if (!password) throw new Error("Fornire la password come argomento");

const hash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,
  parallelism: 4,
});

console.log(hash);
```

Questo script viene eseguito localmente dallo sviluppatore per generare gli hash da inserire nella `STEPS_CONFIG`. Non è mai deployato né eseguito sul server di produzione.
