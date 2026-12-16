# Earthy — Ciclo & Fasi (PWA)

Diario privato del ciclo mestruale e delle sue 4 fasi (*Mestruazione*, *Follicolare*, *Ovulazione*, *Fase Luteale*), progettato per funzionare al **100% in locale e offline** senza account, server esterni o tracciamento.

---

## Privacy e GitHub Pages: i tuoi dati NON vanno su GitHub

Anche se pubblichi questa repository come **pubblica** per usare GitHub Pages gratuitamente:
- su GitHub viene caricato **solo il codice dell'app** (HTML, CSS, JS, icone);
- tutti i tuoi dati (nome, cicli, sintomi, mood, note, PIN) restano salvati **esclusivamente nel tuo dispositivo** dentro `IndexedDB`;
- Earthy non invia richieste di rete verso nessun server né usa CDN o analytics.

Per spostare o copiare i tuoi dati dal PC al telefono (o viceversa), apri il menu del profilo in alto a destra dentro Earthy → **Backup e dati → Esporta backup cifrato (.json)** e importalo sull'altro dispositivo.

---

## Come pubblicare online con GitHub Pages (gratis)

1. Crea una nuova repository vuota su GitHub (senza README o `.gitignore`), ad esempio `earthy-pwa`.
2. Dal terminale dentro questa cartella, collega il repository remoto e fai push sul branch `main`:
   ```bash
   git remote add origin https://github.com/<TUO-USERNAME>/earthy-pwa.git
   git push -u origin main
   ```
3. Su GitHub apri la repository → **Settings → Pages**.
4. Alla voce **Build and deployment → Source**, seleziona **GitHub Actions**.
5. Dopo circa 1 minuto il workflow `Pubblica Earthy su GitHub Pages` completerà il deploy e troverai il tuo link HTTPS:
   `https://<TUO-USERNAME>.github.io/earthy-pwa/`

---

## Come installare Earthy come app

- **iPhone / iPad (iOS):** apri il link HTTPS in **Safari** → tocca **Condividi** → **Aggiungi alla schermata Home**.
- **Android:** apri il link HTTPS in **Chrome** → tocca il banner oppure il menu **⋮ → Installa app** / **Aggiungi a schermata Home**.
- **PC (Windows / Mac):** apri il link HTTPS in **Chrome** o **Edge** → clicca sull'icona **Installa** nella barra degli indirizzi.

---

## Sviluppo locale e test

```bash
# Avvia il server locale su http://127.0.0.1:4175
node server.mjs

# Esegui i test automatici
node --test tests/earthy.test.mjs

# Rigenera le icone PNG (standard + maskable + apple-touch-icon)
node scripts/generate-icons.mjs
```
