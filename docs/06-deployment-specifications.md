# Deployment Specifications — Nexus Treasure Hunt

## 1. Ambienti

| Ambiente | URL | Scopo |
|---|---|---|
| `development` | `localhost:3000` | Sviluppo locale |
| `preview` | `<branch>.vercel.app` | QA / review di PR |
| `production` | `<dominio-custom>` | Pubblico |

I branch di preview su Vercel devono avere accesso **bloccato** (Vercel Password Protection attiva) — non devono essere raggiungibili da utenti non autorizzati durante lo sviluppo.

---

## 2. Configurazione Vercel

### 2.1 `vercel.json`

```json
{
  "framework": "nextjs",
  "regions": ["fra1"],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "no-referrer" }
      ]
    }
  ],
  "redirects": [],
  "rewrites": [],
  "routes": [
    {
      "src": "/\\.env.*",
      "status": 404
    },
    {
      "src": "/package\\.json",
      "status": 404
    },
    {
      "src": "/tsconfig\\.json",
      "status": 404
    }
  ]
}
```

### 2.2 Regione

Scegliere la regione più vicina all'audience target (es. `fra1` per Europa).

---

## 3. Variabili d'Ambiente per Ambiente

### 3.1 `development` (`.env.local`, non committato)

```bash
STEPS_CONFIG=<json-base64-con-hash-di-password-di-test>
UPSTASH_REDIS_REST_URL=<url-redis-dev-o-test>
UPSTASH_REDIS_REST_TOKEN=<token-redis-dev>
NEXT_PUBLIC_BASE_URL=http://localhost:3000
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=  # lasciare vuoto in dev
```

In development, usare password semplici (es. "test1", "test2") per facilitare i test. Gli hash corrispondenti vengono generati con `scripts/generate-hash.ts`.

### 3.2 `production` (Vercel Environment Variables — UI o CLI)

```bash
STEPS_CONFIG=<json-base64-con-hash-password-reali>
UPSTASH_REDIS_REST_URL=<url-redis-prod>
UPSTASH_REDIS_REST_TOKEN=<token-redis-prod>
MAX_CODES=100
PLATFORM_API_URL=<url-api-piattaforma>
PLATFORM_API_KEY=<chiave-api-piattaforma>
NEXT_PUBLIC_POSTHOG_KEY=<posthog-project-api-key>
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
NEXT_PUBLIC_BASE_URL=https://<dominio-custom>
NEXT_PUBLIC_PLATFORM_URL=https://<url-piattaforma>
```

**Nota su `MAX_CODES`**: questa variabile può essere modificata direttamente via Vercel UI senza redeploy (Vercel ricarica le env vars ad ogni request in produzione per i valori non cachati). Questo permette di aumentare il pool di codici a campagna attiva senza interruzioni.

**Regola**: le variabili di produzione non devono mai apparire in:
- File committati nel repository
- Log di CI/CD
- Output di build (verificare con `next build` che non vengano stampate)
- Commenti nel codice

---

## 4. Dominio Custom

1. Configurare il dominio custom in Vercel (Settings → Domains).
2. Aggiungere i record DNS presso il registrar (record A o CNAME verso Vercel).
3. Vercel gestisce automaticamente il certificato TLS (Let's Encrypt).
4. Abilitare **HSTS** nell'header `Strict-Transport-Security` (già incluso nella config security headers).
5. Dopo almeno 30 giorni di uptime stabile, valutare l'invio del dominio a [hstspreload.org](https://hstspreload.org).

### 4.1 Scelta del Dominio

Il dominio non deve rivelare il brand prima del reveal. Opzioni:
- Dominio neutro/criptico: `nexus-protocol.io`, `signal-lost.xyz`, ecc.
- Evitare: domini che contengono "treasurehunt", "nexus-tracker", o altri termini rivelatori.

---

## 5. CI/CD Pipeline

### 5.1 Workflow GitHub Actions (raccomandato)

```yaml
# .github/workflows/deploy.yml
name: Deploy to Vercel

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build-and-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"

      - run: npm ci

      - name: Type check
        run: npm run type-check

      - name: Build
        run: npm run build
        env:
          STEPS_CONFIG: ${{ secrets.STEPS_CONFIG_TEST }}
          UPSTASH_REDIS_REST_URL: ${{ secrets.UPSTASH_REDIS_REST_URL_TEST }}
          UPSTASH_REDIS_REST_TOKEN: ${{ secrets.UPSTASH_REDIS_REST_TOKEN_TEST }}

      - name: Security audit — no source maps
        run: |
          COUNT=$(find .next -name "*.map" | wc -l)
          if [ "$COUNT" -gt 0 ]; then
            echo "FAIL: source maps trovate in produzione"
            exit 1
          fi

      - name: Security audit — no secrets in bundle
        run: |
          if grep -r "argon2id" .next/static/ 2>/dev/null; then
            echo "FAIL: hash argon2id trovato nel bundle client"
            exit 1
          fi

  deploy-preview:
    needs: build-and-audit
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npx vercel deploy --token=${{ secrets.VERCEL_TOKEN }}

  deploy-production:
    needs: build-and-audit
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npx vercel deploy --prod --token=${{ secrets.VERCEL_TOKEN }}
```

### 5.2 Secrets GitHub Actions

I seguenti secret devono essere configurati nel repository GitHub (Settings → Secrets → Actions):

| Secret | Descrizione |
|---|---|
| `VERCEL_TOKEN` | Token API Vercel per deploy CLI |
| `STEPS_CONFIG_TEST` | Config step con password di test (per build in CI) |
| `UPSTASH_REDIS_REST_URL_TEST` | Redis di test |
| `UPSTASH_REDIS_REST_TOKEN_TEST` | Token Redis di test |

Le variabili di produzione (`STEPS_CONFIG` con password reali) non devono mai essere nei secret GitHub — sono gestite direttamente su Vercel.

---

## 6. Checklist Pre-Launch

### 6.1 Sicurezza

- [ ] Source maps disabilitate (`productionBrowserSourceMaps: false`)
- [ ] Nessun `console.log` nel bundle produzione (Terser `drop_console: true`)
- [ ] Header `X-Powered-By` assente (verificare con `curl -I`)
- [ ] Header CSP configurato e testato
- [ ] HTTPS forzato (HSTS header presente)
- [ ] Cookie `progress_token` ha flag `HttpOnly; Secure; SameSite=Strict`
- [ ] Rate limiting attivo e testato (6° tentativo dà 429)
- [ ] Argon2id configurato con parametri corretti (64MB, 3 iter)
- [ ] `jwtSecret` generato con `crypto.randomBytes(32)` (non una stringa manuale)
- [ ] File `.env.local` escluso da git (in `.gitignore`)
- [ ] Nessun secret committato nel repository (verificare con `git log -p | grep STEPS_CONFIG`)
- [ ] Preview deployment protetti con Vercel Password Protection

### 6.2 Funzionalità

- [ ] Flusso completo testato end-to-end (step 1 → reveal)
- [ ] Risposta errata dà feedback criptico corretto
- [ ] Rate limit funziona correttamente (blocco dopo N tentativi)
- [ ] Boot sequence funziona e si può skippare
- [ ] Animazioni glitch funzionanti in Chrome, Firefox, Safari
- [ ] Mobile responsive (testare su viewport 375px)
- [ ] Cookie persiste nella sessione (ricarica pagina mantiene progressione)
- [ ] Cookie scade correttamente dopo `jwtTtlSeconds`
- [ ] Tentativo di accesso diretto a `/step/2` senza token → redirect a `/`
- [ ] Tentativo di accesso a `/reveal` senza token finale → redirect a `/`
- [ ] Form registrazione email invia correttamente al provider

### 6.3 Performance

- [ ] Lighthouse score (produzione): Performance ≥ 90
- [ ] LCP step 1 < 1.5s su connessione simulata 4G
- [ ] Font self-hosted (nessuna richiesta a fonts.googleapis.com)
- [ ] Nessuna risorsa bloccante above-the-fold

### 6.4 Analytics

- [ ] PostHog script caricato correttamente (verificare in Network tab)
- [ ] PostHog configurato in modalità cookieless (`persistence: 'memory'`)
- [ ] Eventi custom registrati: `step_viewed`, `attempt_failed`, `step_completed`, `reveal_reached`, `code_distributed`, `codes_exhausted_seen`
- [ ] Nessun dato personale inviato a PostHog prima del consenso

### 6.4b Allegati

- [ ] Per ogni PDF allegato: aprire il file nel browser e verificare che "Proprietà documento" sia vuoto (autore, software, data non identificativi)
- [ ] Verificare che i PDF in `content/attachments/` non siano accessibili direttamente via URL (es. `GET /content/attachments/step_01.pdf` → 404)
- [ ] Se si usa YouTube: verificare che il canale non abbia nome/logo/video riconducibili a NexusAI
- [ ] Verificare che l'embed usi `youtube-nocookie.com` e `rel=0`
- [ ] Test accesso allegato senza token → 401
- [ ] Test accesso allegato con token per step inferiore → 403

### 6.5 Scarsità

- [ ] Counter Redis `nexus:codes:distributed` inizializzato a 0 prima del lancio
- [ ] `MAX_CODES` impostato al valore corretto su Vercel
- [ ] Test: completare la caccia con `MAX_CODES=1`, verificare che il secondo completamento mostri la schermata "esauriti"
- [ ] Test: verificare idempotenza (stessa sessione riceve sempre lo stesso codice)

### 6.5 Contenuto

- [ ] Tutti i testi degli enigmi scritti e inseriti nei file `content/step_XX.json`
- [ ] Hash delle password reali generati e inseriti in `STEPS_CONFIG` su Vercel
- [ ] Testi del reveal scritti e approvati
- [ ] Link di condivisione social punta all'URL corretto dello step 1

---

## 7. Monitoraggio Post-Launch

| Metrica | Strumento | Alert |
|---|---|---|
| Uptime | Vercel Status / UptimeRobot | < 99% uptime |
| Error rate API | Vercel Logs | > 1% 5xx in 5 minuti |
| Rate limit hits | Upstash Metrics | Picco anomalo (possibile attacco) |
| Completion rate step | PostHog Events | Drop anomalo su uno step specifico |
| Codici distribuiti | Redis `nexus:codes:distributed` | Monitoraggio giornaliero (avviso manuale a soglia 80%) |
| Codici esauriti visti | PostHog `codes_exhausted_seen` | Segnala se aumentare il pool |

---

## 8. Procedura di Aggiornamento delle Password (Post-Launch)

Se è necessario cambiare la password di uno step dopo il lancio (es. diffusione non autorizzata):

```bash
# 1. Generare nuovo hash
npx tsx scripts/generate-hash.ts "nuova-password-step-N"

# 2. Aggiornare STEPS_CONFIG in Vercel (via CLI o UI)
vercel env pull .env.local.tmp  # Scarica config attuale
# Modificare l'hash dello step N nel JSON base64
vercel env add STEPS_CONFIG production  # Reimpostare con nuovo valore

# 3. Rideploy (Vercel ricarica le env vars al prossimo deploy)
git commit --allow-empty -m "chore: force redeploy"
git push

# 4. Verificare che il rate limiting conti sia stato resettato (opzionale)
# Redis: DEL rl:ip:* e rl:session:* (solo se necessario)
```

Il cambio è istantaneo dopo il deploy — nessun vecchio token viene invalidato (i token contengono solo lo step, non la password).
