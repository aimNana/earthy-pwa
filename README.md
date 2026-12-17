<div align="center">
  <img src="./icons/icon.svg" alt="Earthy icon" width="88" height="88" />
  <h1>Earthy</h1>
  <p>
    <strong>Private, offline-first menstrual cycle &amp; 4-phase tracker PWA.</strong><br />
    <sub>Designed for one-handed mobile use · Zero backend · Zero external dependencies · Italian UI</sub>
  </p>
  <p>
    <a href="https://aimnana.github.io/earthy-pwa/">
      <img src="https://img.shields.io/badge/Open_PWA-GitHub_Pages-922935?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Open PWA on GitHub Pages" />
    </a>
    <img src="https://img.shields.io/badge/Offline_First-IndexedDB-465735?style=for-the-badge" alt="Offline-First IndexedDB" />
    <img src="https://img.shields.io/badge/Encryption-AES--GCM_256-132605?style=for-the-badge" alt="AES-GCM 256 Encryption" />
    <img src="https://img.shields.io/badge/UI-Italiano-7a8732?style=for-the-badge" alt="UI in Italian" />
  </p>
  <p>
    <a href="https://github.com/aimNana/earthy-pwa/issues/new?title=Request%3A%20English%20UI%20translation&body=Hi!%20I%20would%20love%20to%20use%20Earthy%20with%20an%20English%20UI.">
      <img src="https://img.shields.io/badge/English_UI%3F-Request_Translation-c97b63?style=flat-square&logo=github&logoColor=white" alt="Request English UI translation via GitHub Issue" />
    </a>
  </p>
</div>

---

## Overview

**Earthy** lets you track your menstrual cycle, daily symptoms, moods, and all 4 cycle phases (*Mestruazione*, *Fase Follicolare*, *Ovulazione*, and *Fase Luteale* — distinguishing early vs. late luteal days) without accounts, trackers, CDNs, or cloud servers.

Every log stays strictly on your own device inside **IndexedDB** (with optional client-side **AES-GCM 256-bit** vault encryption), while adaptive predictions, recurring symptom patterns, and personalized **Cycle Syncing** guides calibrate themselves automatically to your own cycle history.

---

## Preview

> All screenshots below use synthetic sample cycle data.

<table align="center">
  <tr>
    <td align="center" width="25%">
      <img src="./.github/assets/home.png" alt="Home screen with 4-phase cycle ring and quick daily symptoms" width="185" /><br />
      <sub><strong>Home &amp; Cycle Ring</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/mood.png" alt="12 organic mood characters daily check-in modal" width="185" /><br />
      <sub><strong>12-Mood Check-in</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/tips.png" alt="Personalized Cycle Syncing guides adapted to today's moods and symptoms" width="185" /><br />
      <sub><strong>Cycle Syncing &amp; Tips</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/analytics.png" alt="Cycle length history chart, typical range band, and symptom patterns" width="185" /><br />
      <sub><strong>Insights &amp; Analytics</strong></sub>
    </td>
  </tr>
</table>

---

## Key Features

| Area | What it does |
| :--- | :--- |
| **Interactive 4-Phase Ring &amp; Home** | Visual botanical ring centered on your current cycle day and phase (*Mestruazione*, *Fase Follicolare*, *Ovulazione*, *Fase Luteale*), plus clickable phase pills to preview each stage. |
| **Adaptive Predictions &amp; Delays** | Weighted moving average across up to 6 non-excluded cycles with automatic outlier filtering, fertile/ovulation window estimates, and clear delay messaging (e.g. `Giorno 31 — ciclo atteso da 2 giorni`). |
| **12-Mood Check-in (5-Min Smart Rule)** | First-open mood check-in (toggleable in Settings) and instant header pill featuring 12 custom botanical SVG mood characters. Logging another mood within 5 minutes replaces accidental taps; later logs capture daily mood shifts. |
| **Quick Symptoms &amp; Custom Tags** | Tap-to-save symptom chips directly on the Home screen, inline creation of new reusable tags, and full tag management (add/hide) synchronized with daily logging. |
| **Personalized Cycle Syncing (`Consigli`)** | Compact daily *Alimentazione*, *Movimento*, and *Focus &amp; Cura* highlights on Home linking to rich phase guides dynamically adapted to today's logged symptoms and moods — plus a 1-tap button to jump back to your active phase while browsing others. |
| **Full-Cycle Hormone Curve** | Interactive SVG curve of Estrogen, Progesterone, and LH across all 4 colored phase bands (`G1–G28+`) with day-range chips underneath to inspect any cycle day. |
| **Insights, Patterns &amp; Medical Report** | Average cycle and period length KPIs, yearly cycle-length bar chart with shaded `21–35 gg` typical range band, recurring phase-based symptom pattern detection, dot-timeline history, and a printable **12-Month PDF Medical Report**. |
| **On-Demand Calendar &amp; Period Recovery** | Monthly calendar opened straight from the header with cycle/prediction markers and selected-day details, plus a quick **Registra mestruazione** flow that effortlessly backdates forgotten start dates. |

---

## Privacy, Security &amp; Backup

- **Zero Backend, Zero Telemetry, Strict CSP:** No external API requests, zero third-party CDNs or fonts, and a strict Content Security Policy locking `default-src`, `script-src`, `style-src`, and `connect-src` to `'self'`.
- **Optional AES-GCM 256-Bit Vault:** Protect the app with an optional PIN using **Web Crypto API** (`PBKDF2-SHA256` with 250,000 iterations + `AES-GCM 256-bit`), encrypting your entire IndexedDB vault in place on-device.
- **Encrypted Portable Backups:** Export and restore all cycles, daily logs, tags, and profile settings anytime as a password-protected `.json` backup via **Profile Menu → Backup cifrato**.

---

## Tech Stack &amp; Local Development

- **Stack:** Zero-dependency Vanilla JavaScript (ES Modules), HTML5 `<dialog>` &amp; Popover API, CSS Custom Properties, IndexedDB, Web Crypto API, SVG DOM rendering, Service Worker (`Network-First` offline shell), Node.js built-in test runner.

```bash
# Start local development server on http://127.0.0.1:4175
node server.mjs

# Run automated unit tests (cycle engine, dates, crypto, moods, cycle syncing)
node --test tests/earthy.test.mjs

# Regenerate PNG app icons (standard, maskable, Apple Touch Icon)
node scripts/generate-icons.mjs
```

GitHub Pages deployment runs automatically on every push to `main` via GitHub Actions ([`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)).

---

## Installing as a PWA

1. Open **[https://aimnana.github.io/earthy-pwa/](https://aimnana.github.io/earthy-pwa/)** on Android (Chrome), iPhone/iPad (Safari), or Desktop (Chrome/Edge).
2. Tap **Installa** on the top banner or open **Profile Menu → Installa come app** (on Android/Desktop Chrome &amp; Edge this triggers the native 1-tap install dialog; on iOS Safari follow the guided **Condividi → Aggiungi alla schermata Home** steps).
3. Once cached, the app opens standalone at full screen and works **100% offline**.

---

## Contributors

Thanks to everyone who built and shaped **Earthy**:

<a href="https://github.com/aimNana/earthy-pwa/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=aimNana/earthy-pwa" alt="Contributors" />
</a>

- **[@aimNana](https://github.com/aimNana)** — Creator &amp; Maintainer
