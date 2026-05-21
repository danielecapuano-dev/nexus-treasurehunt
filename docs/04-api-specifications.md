# API Specifications — Nexus Treasure Hunt

## Principi Generali

- Tutte le API sono **server-side only** (Next.js Route Handlers con `export const runtime = "nodejs"`)
- Nessuna risposta espone dettagli interni (stack, framework, step config, hash)
- Tutti gli endpoint restituiscono `Content-Type: application/json`, eccetto `/api/attachment/[stepId]` che restituisce `application/pdf`
- I cookie di sessione vengono gestiti server-side con flag `HttpOnly; Secure; SameSite=Strict`
- Ogni risposta include un header `X-Request-Id` (UUID v4) per tracciabilità nei log interni

---

## Endpoint 1 — GET /api/content

Restituisce il testo dell'enigma per lo step corrente dell'utente autenticato.

### Autenticazione

Richiede cookie `progress_token` valido. Lo step servito è quello indicato nel token.

Per **step 1** (landing pubblica): nessun cookie richiesto. Il server riconosce l'assenza di cookie e serve il contenuto dello step 1.

### Request

```http
GET /api/content HTTP/1.1
Cookie: progress_token=<jwt>
```

Nessun body, nessun query parameter.

### Response — 200 OK

```typescript
{
  step: number;           // Numero dello step corrente
  content: {
    title?: string;       // Titolo criptico (opzionale)
    body: string;         // Testo dell'enigma
    hint?: string;        // Hint (presente solo se il server decide di mostrarlo — vedi logica hint)
    visualElement?: {
      type: "ascii" | "image";
      value: string;
    };
  };
  isLast: boolean;        // true se questo è l'ultimo step prima del reveal
}
```

**Nota**: il campo `isLast` è l'unica informazione di progressione esposta al client, e solo implicitamente (permette alla UI di preparare la transizione finale). Il numero totale di step NON è mai esposto.

### Response — 401 Unauthorized

```json
{ "error": "UNAUTHORIZED" }
```

Token assente, malformato, scaduto o con fingerprint non corrispondente.

### Response — 500 Internal Server Error

```json
{ "error": "INTERNAL_ERROR" }
```

Nessun dettaglio. Log interni su Vercel Logs.

### Logica Hint

L'hint (se presente nel content file) viene incluso nella risposta solo se il server rileva ≥ 3 tentativi falliti per quella sessione sullo step corrente (dato letto da Redis). Questo è opzionale e configurabile step per step.

### Struttura risposta con allegato

Quando lo step ha un allegato, la risposta include il campo `attachment`:

```typescript
{
  step: number;
  content: { ... };
  isLast: boolean;
  attachment?: {
    type: "pdf";
    label: string;
    url: string;    // "/api/attachment/1" — endpoint protetto, non un path diretto al file
  } | {
    type: "video";
    platform: "youtube" | "vimeo";
    videoId: string;
    startTime?: number;
    label?: string;
  };
}
```

Per i PDF, il client usa la `url` per richiedere il file via `/api/attachment/[stepId]` (autenticato). Per i video, il client costruisce l'embed direttamente dal `videoId` — nessuna richiesta server aggiuntiva.

---

## Endpoint 1b — GET /api/attachment/[stepId]

Serve il file PDF allegato allo step indicato. L'accesso è controllato — solo chi ha un token valido per quello step può scaricare il file.

### Autenticazione

Richiede cookie `progress_token` valido. Lo `step` nel token deve corrispondere allo `stepId` nel path (o essere superiore — chi ha già superato uno step può riaccedere al suo allegato).

### Request

```http
GET /api/attachment/2 HTTP/1.1
Cookie: progress_token=<jwt>
```

Nessun body, nessun parametro.

### Flusso di Elaborazione Server

```
1. Verifica cookie progress_token
   → Se invalido/assente: 401

2. Estrai step dal token. Verifica che token.step >= stepId richiesto
   → Se inferiore: 403 FORBIDDEN (l'utente non ha ancora raggiunto quello step)

3. Leggi il file da content/attachments/step_NN.pdf (path costruito server-side)
   → File non esiste: 404

4. Strip metadati PDF (vedi §sicurezza)

5. Restituisci il file con headers corretti
```

### Response — 200 OK

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: inline; filename="documento.pdf"
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
```

Body: il file PDF binario con metadati rimossi.

`Content-Disposition: inline` apre il PDF nel browser (non forza il download). Su mobile, alcuni browser aprono il PDF in una app esterna — comportamento accettabile.

`Cache-Control: private, no-store` previene che intermediari (CDN, proxy) cachino il file.

### Response — 401 / 403 / 404 / 500

Standard come sopra. Il 403 è usato (invece del 404) solo per step a cui l'utente non ha ancora accesso — rivela che lo step esiste, ma è accettabile perché il numero totale di step non è comunque esposto.

---

## Endpoint 2 — POST /api/validate

Valida la risposta dell'utente per lo step corrente. In caso di successo, emette un nuovo token per lo step successivo.

### Autenticazione

Richiede cookie `progress_token` valido (o assenza di cookie per step 1).

### Request

```http
POST /api/validate HTTP/1.1
Content-Type: application/json
Cookie: progress_token=<jwt>

{
  "answer": "<input utente>"
}
```

### Validazione Input

| Campo | Regola |
|---|---|
| `answer` | Stringa, obbligatoria, lunghezza 1–512 caratteri |
| `answer` | Stripped di whitespace iniziale e finale prima del confronto |
| Campi extra | Ignorati silenziosamente |

Se `answer` è assente o non è stringa: risposta 400 con `{ "error": "INVALID_INPUT" }`.

### Flusso di Elaborazione Server

```
1. Leggi e verifica cookie progress_token
   → Se invalido/assente: 401 UNAUTHORIZED

2. Estrai step corrente dal token (payload.step)

3. Controlla rate limit per (IP, sessionId)
   → Se limitato: 429 RATE_LIMITED con header Retry-After

4. Leggi hash della password per step corrente dalla config in memoria

5. Confronto timing-safe:
   argon2.verify(storedHash, answer.trim())
   → false: incrementa contatore Redis, risposta 200 con success=false
   → true: procedi al punto 6

6. Determina prossimo step:
   → Se step corrente è l'ultimo: nextPath = "/reveal"
   → Altrimenti: nextPath = "/step/<step+1>"

7. Crea nuovo JWT:
   {
     iss: "nexus-th",
     sub: sessionId (dal token precedente),
     iat: now,
     exp: now + jwtTtlSeconds,
     jti: uuid(),
     step: step + 1,
     fp: fingerprint(request)
   }

8. Set-Cookie progress_token=<new_jwt>; HttpOnly; Secure; SameSite=Strict; Path=/

9. Invalida (opzionale) il vecchio jti in Redis per prevenire riuso

10. Risposta 200 con success=true e nextPath
```

### Response — 200 OK (risposta corretta)

```typescript
{
  success: true;
  nextPath: string;   // "/step/2", "/step/3", ..., "/reveal"
}
```

Il cookie viene impostato nell'header della risposta HTTP, non nel body.

### Response — 200 OK (risposta errata)

```typescript
{
  success: false;
  // Nessun campo aggiuntivo — mai indicare il motivo del fallimento
}
```

Il codice HTTP rimane 200 anche per risposta errata. Questo è intenzionale: evita che un attaccante distingua tra "formato input non valido" e "password sbagliata" tramite status code differenti. La distinzione tra fallimento e errore di sistema è preservata (errori di sistema danno 5xx).

### Response — 400 Bad Request

```json
{ "error": "INVALID_INPUT" }
```

Input malformato (campo answer assente, non stringa, troppo lungo).

### Response — 401 Unauthorized

```json
{ "error": "UNAUTHORIZED" }
```

### Response — 429 Too Many Requests

```json
{ "error": "RATE_LIMITED" }
```

Header aggiuntivi:
```http
Retry-After: 60
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
X-RateLimit-Reset: <unix_timestamp>
```

### Response — 500 Internal Server Error

```json
{ "error": "INTERNAL_ERROR" }
```

---

## Endpoint 3 — GET /api/reveal-code (Step Finale)

Restituisce il codice sconto univoco per la sessione corrente. Gestisce la logica di scarsità. Visibile solo dopo aver completato tutti gli step.

### Autenticazione

Richiede cookie `progress_token` con payload `completed: true` (flag impostato al superamento dell'ultimo step di gioco).

### Request

```http
GET /api/reveal-code HTTP/1.1
Cookie: progress_token=<jwt>
```

Nessun body, nessun parametro.

### Flusso di Elaborazione Server

```
1. Verifica cookie progress_token
   → Se invalido/assente o completed !== true: 401 UNAUTHORIZED

2. Estrai sessionId (sub) dal token

3. Controlla Redis: esiste codeBySession[sessionId]?
   → Sì: restituisci il codice già assegnato (risposta idempotente)
   → No: procedi al punto 4

4. Leggi codesDistributed da Redis
   → Se >= MAX_CODES: restituisci { exhausted: true }

5. INCR atomico su codesDistributed
   → Se risultato > MAX_CODES:
       DECR (rollback race condition)
       → restituisci { exhausted: true }

6. Chiama API piattaforma: POST {PLATFORM_API_URL}/codes/generate
   Headers: Authorization: Bearer {PLATFORM_API_KEY}
   → In caso di errore (timeout, 5xx):
       DECR codesDistributed (rollback)
       → restituisci 503

7. Salva in Redis: SET nexus:code:{sessionId} = codice  EX 7776000 (90 giorni)

8. Restituisci { code: "NEXUS-XXXX-XXXX", exhausted: false }
```

### Response — 200 OK (codice disponibile)

```typescript
{
  exhausted: false;
  code: string;          // Es. "NEXUS-A1B2-C3D4"
  platformUrl: string;   // URL della piattaforma con ?ref=treasurehunt (costruito server-side)
}
```

### Response — 200 OK (codici esauriti)

```typescript
{
  exhausted: true;
  // Nessun codice — il client mostra la schermata alternativa
}
```

Il codice HTTP rimane 200 in entrambi i casi — il client distingue dallo stato `exhausted`.

### Response — 401 Unauthorized

```json
{ "error": "UNAUTHORIZED" }
```

### Response — 503 Service Unavailable

```json
{ "error": "CODE_GENERATION_FAILED" }
```

Generato quando la chiamata all'API della piattaforma fallisce. Il counter Redis viene rollbackato. Il client mostra un messaggio di errore temporaneo con invito a riprovare.

### Response — 400/500

Standard come sopra.

---

## Endpoint 4 — POST /api/waitlist (Codici Esauriti — Opzionale)

Raccoglie l'email di utenti che hanno completato la caccia ma non hanno ricevuto un codice perché esauriti. L'endpoint è attivo solo quando il pool è terminato.

### Autenticazione

Richiede cookie `progress_token` con `completed: true`.

### Request

```http
POST /api/waitlist HTTP/1.1
Content-Type: application/json
Cookie: progress_token=<jwt>

{
  "email": "<email utente>"
}
```

### Validazione

| Campo | Regola |
|---|---|
| `email` | Stringa, formato email RFC 5322, max 254 caratteri |

### Elaborazione

1. Verifica token (`completed: true`)
2. Verifica che i codici siano effettivamente esauriti (`codesDistributed >= MAX_CODES`) — prevenire abuso
3. Salva email nel provider email configurato via API server-side
4. Risposta immediata — nessun feedback su duplicati (per privacy)

### Response

```json
{ "success": true }
```

Il provider email e le credenziali API vengono aggiunte dopo la decisione sul provider.

---

## Comportamento dei Cookie

| Attributo | Valore | Motivazione |
|---|---|---|
| `HttpOnly` | true | JavaScript lato client non può leggere il token |
| `Secure` | true | Inviato solo su HTTPS |
| `SameSite` | `Strict` | Prevenzione CSRF |
| `Path` | `/` | Valido per tutte le route |
| `Max-Age` | `jwtTtlSeconds` (default 604800) | Scade dopo 7 giorni |
| `Domain` | Non impostato | Valido solo per il dominio esatto |

---

## Gestione Errori — Principio di Opacità

Tutte le risposte di errore seguono il principio di **minima informazione**:

- Nessun messaggio di errore verbose
- Nessuno stack trace
- Nessun riferimento a librerie, file, o righe di codice
- Il codice HTTP è scelto per rivelare il minimo indispensabile:
  - `400`: input malformato (l'utente sa cosa ha sbagliato nel formato)
  - `401`: non autenticato (l'utente sa che serve il token)
  - `429`: rate limited (l'utente deve aspettare)
  - `500`: errore server (nessun dettaglio)
  - `200` con `success: false`: risposta sbagliata (non è un "errore HTTP" — è una risposta applicativa)

---

## Headers di Risposta API

Tutti gli endpoint API includono:

```http
Content-Type: application/json
X-Content-Type-Options: nosniff
X-Request-Id: <uuid-v4>
Cache-Control: no-store, no-cache, must-revalidate
Pragma: no-cache
```

Gli endpoint API non includono:
- `X-Powered-By` (rimosso globalmente da Next.js config)
- `Server` (rimosso dal reverse proxy / Vercel)
- `X-Frame-Options` (non rilevante per API JSON)
