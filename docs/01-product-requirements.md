# Product Requirements Document — Nexus Treasure Hunt

## 1. Visione del Prodotto

Nexus Treasure Hunt è una campagna di marketing interattiva presentata come esperienza digitale criptica a step progressivi. L'utente viene condotto attraverso una serie di enigmi tematici sul mondo del lavoro e del tempo, fino a scoprire il prodotto finale: **Nexus**, un time tracker AI-powered che ridefinisce il tracciamento delle attività lavorative.

L'esperienza deve comunicare: mistero, intelligenza, controllo del tempo. L'utente non deve mai capire esplicitamente di essere davanti a una campagna di marketing finché non raggiunge il reveal finale.

---

## 2. Obiettivi

| Obiettivo | Metrica di successo |
|---|---|
| Generare curiosità e coinvolgimento | Completion rate per step > 60% |
| Conversione al reveal | Utenti che arrivano al reveal cliccano il link con codice sconto |
| Viralità organica | Condivisioni social degli step (screenshot dell'enigma) |
| Brand awareness | Associazione emotiva con "intelligenza del tempo" — brand sconosciuto fino al reveal |

---

## 3. Audience

- Professionisti del lavoro knowledge-intensive (developer, designer, PM, consulenti)
- Età 24–40
- Abituati a esperienze digitali sofisticate
- Apprezzano il gaming, i puzzle, l'estetica tech/hacker

---

## 4. Flusso dell'Esperienza

### 4.1 Struttura degli Step

La piattaforma è composta da **3 o 4 step** (numero definitivo da confermare nella fase di content). Ogni step segue questa struttura:

```
┌─────────────────────────────────────────┐
│  [Atmosfera visiva / elemento narrativo] │
│                                          │
│  [Testo dell'enigma]                     │
│                                          │
│  > _  (prompt di input)                  │
│                                          │
│  [Submit]                                │
└─────────────────────────────────────────┘
```

### 4.2 Progressione

1. **Step 1** — Accessibile senza autenticazione. È il punto di ingresso pubblico (link Meta Ads).
2. **Step 2..N** — Accessibili solo con un token di progressione valido emesso dal server al superamento dello step precedente.
3. **Step Finale (Reveal)** — Accessibile solo con token per l'ultimo step. Rivela il brand e distribuisce il codice sconto univoco tramite API della piattaforma.

### 4.3 Regole di Navigazione

- Non è possibile accedere direttamente a un URL di step superiore senza token valido.
- Il token persiste per **30 giorni** (cookie HttpOnly long-lived) — chi completa può rivedere il reveal senza rigiocare.
- Il token non è trasferibile: legato all'impronta di sessione (IP + User-Agent).
- Non esiste un tasto "indietro" nella UI — il percorso è sempre in avanti.
- Non vengono mostrati il numero totale di step né l'indicatore di progresso (alimenta il mistero).

---

## 5. Requisiti Funzionali

### RF-01 — Visualizzazione Enigma
- Il sistema deve mostrare il contenuto dell'enigma corrente (testo, eventuale immagine o elemento visivo).
- Il contenuto è statico per step ma può includere elementi animati CSS.
- Il testo dell'enigma è recuperato dal server (non hardcoded nel bundle client).

### RF-02 — Input Password
- Campo di input singolo, tipo `password` (caratteri mascherati).
- Submit possibile via tasto Invio o pulsante.
- Nessun placeholder che suggerisca il formato della risposta.
- Nessun validator lato client — tutto avviene lato server.

### RF-03 — Validazione Server-Side
- L'input viene inviato al server tramite richiesta HTTP POST.
- Il server confronta l'hash dell'input con l'hash memorizzato per lo step corrente.
- Il confronto avviene con funzione timing-safe.
- In caso di successo: viene emesso un nuovo token per lo step successivo.
- In caso di fallimento: risposta generica, contatore tentativi incrementato.

### RF-04 — Feedback Utente
- Successo: transizione animata verso lo step successivo.
- Errore: messaggio generico ("accesso negato" o equivalente criptico), nessun dettaglio.
- Dopo 5 tentativi falliti: blocco temporaneo con countdown visibile (60 secondi, escalation esponenziale).

### RF-05 — Step Finale / Reveal
- Animazione di "sblocco" più elaborata.
- Reveal progressivo del brand (logo + tagline + 3 feature chiave).
- Il server chiama l'API della piattaforma per generare un codice sconto univoco per quella sessione.
- Il codice viene mostrato in chiaro nella schermata del reveal, con CTA diretta alla piattaforma.
- Se il codice è già stato distribuito per questa sessione (utente che ri-visita), il server restituisce il codice precedentemente assegnato (idempotente — stesso sessionId, stesso codice).
- Condivisione social: possibilità di condividere un testo pre-compilato su Meta (senza rivelare la soluzione).

### RF-05b — Scarsità (Feature Critica)
- Il sistema ammette un numero massimo configurabile di codici distribuibili (es. 100).
- Il contatore è atomico e persistente in Redis.
- Ogni distribuzione di codice incrementa il contatore. Se `codes_distributed >= MAX_CODES`, nessun nuovo codice viene generato.
- **Stato "codici esauriti"**: chi completa la caccia quando i codici sono già terminati vede una schermata alternativa — viene comunque celebrato per il completamento, ma informato che i codici sono esauriti. Può lasciare facoltativamente la propria email per essere avvisato di future disponibilità.
- Il contatore corrente (es. "47/100 codici ancora disponibili") può essere mostrato opzionalmente prima del completamento per aumentare l'urgenza — questa è una decisione di content da prendere nella fase successiva.
- `MAX_CODES` è configurabile via variabile d'ambiente, modificabile senza redeploy tramite Vercel UI.

### RF-06 — Analytics
- Provider: **PostHog** (self-hosted o cloud, con opt-out GDPR).
- Eventi tracciati: `step_viewed`, `attempt_failed`, `step_completed`, `reveal_reached`, `code_distributed`, `codes_exhausted_seen`.
- Proprietà evento: `step_number`, `session_id` (anonimizzato), `time_on_step`.
- Compatibile con GDPR: nessun cookie senza consenso (PostHog configurato in modalità cookieless).

---

## 6. Requisiti Non Funzionali

### RNF-01 — Performance
- Tempo di caricamento primo step: < 1.5s (LCP) su connessione 4G.
- Nessuna risorsa bloccante above-the-fold.

### RNF-02 — Compatibilità
- Browser: Chrome 100+, Firefox 100+, Safari 15+, Edge 100+.
- Dispositivi: **mobile-first** — il traffico primario proviene da Meta Ads (smartphone). Desktop pienamente supportato ma non è il target primario.
- Risoluzione minima supportata: 375px (iPhone SE). Target primario: 390px (iPhone 14).
- L'esperienza su mobile deve essere identicamente curata all'esperienza desktop.

### RNF-03 — Disponibilità
- Uptime target: 99.5% durante il periodo di campagna.

### RNF-04 — Sicurezza
- Nessuna logica di validazione password nel client.
- Nessun hash o password esposta in bundle JS, source maps, o network responses.
- Tutte le comunicazioni via HTTPS.
- Vedi documento `04-security-specifications.md` per specifiche complete.

### RNF-05 — Opacità Tecnologica
- Lo stack tecnologico non deve essere identificabile da ispezione del browser.
- Vedi documento `04-security-specifications.md` — sezione "Methodology Concealment".

---

## 7. Fuori Scope (v1)

- Account utente persistenti (la progressione è basata su sessione/token, non su account)
- Leaderboard o classifiche
- Multiplayer o collaborazione
- Versione mobile nativa (app)
- Localizzazione in lingue diverse dall'italiano
- Pannello di amministrazione (monitoring via PostHog, gestione password via Vercel env vars)
