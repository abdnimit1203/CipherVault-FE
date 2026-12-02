# CipherVault: Folder redesign + browser extension plan

> Status (02/12/2026): **Paused.** The owner is working on another app first.
> Phase 0 is coded but not committed. Everything else is planning only.
> Written so a future session (human or agent) can resume without the original chat.

---

## Phase 0: Folder-based vault home (CODED, needs final check)

**Branch:** `feat/folder-vault` in `CipherVault-FE`. No commits yet. All changes are in the working tree.

**Problem:** The vault home was one flat list. With 16+ items it was a very long scroll, and the
greeting and Vault Health cards took up half the first screen on a phone.

**What changed**

| File | Change |
|---|---|
| `src/app/dashboard/page.tsx` | Rewritten. One compact header card (greeting, plus a health strip with Weak/Reused chips), sticky search, 2×2 folder grid with a gradient per folder, "Recently updated" (4 items), folder detail view with back arrow, A–Z groups when a list has more than 8 items, compact 56px rows with a weak (amber) / reused (rose) dot. |
| `src/lib/vaultFolders.ts` | New. Folder names, colours, icons, `folderOf()`, `isWeakPassword()`. |
| `src/context/VaultContext.tsx` | Maps `createdAt` / `updatedAt` from the API (used for "Recently updated"). |
| `src/app/dashboard/generator/page.tsx` | Mobile fix. Password gets its own full-width line with the buttons below it (it was wrapping onto 3–4 lines). Lighter font weights, less padding. |

**Design decisions**
- **Folders = the existing `owner` field** (`Personal | Family | Friend | Other`). No backend change.
- **The open view lives in the URL** (`/dashboard?f=Family`, `?f=all`, `?f=weak`, `?f=reused`), so the phone's back button returns to home. The page is wrapped in `<Suspense>`, which Next 16 requires for `useSearchParams`.
- **No site favicons.** A favicon service would leak every site in the vault to a third party, which breaks the zero-knowledge promise. Letter avatars use the folder colour instead.
- **No quick-copy button on rows.** Copying the password must still go through the PIN gate in `PasswordDetailsDialog`.

**Left to do (~15–20 min)**
1. Stop the dev server, then run `npm run build`. It must pass with `--webpack`, and this also checks the Suspense requirement.
2. Look at it on the POCO X2 (393×873) and Realme C85 Pro (412×895) profiles.
3. Commit, merge into `main`, and Netlify deploys.

**Known lint errors that were there before this work (not caused by it):** `VaultContext.tsx` (`any`, setState in effect) and `generator/page.tsx:46` (setState in effect).

---

## Phase A: Multi-account support in the web app (do this BEFORE the extension)

**Problem:** On sites like GitHub or ElevenLabs the owner uses several accounts. LastPass matches by
**domain only**, so logging in with account B offers to "update" account A's password, and the saved
passwords get swapped.

Add these fields **inside the encrypted payload**. No backend or schema change is needed, and the
server can't read them, so zero-knowledge stays intact.

| Field | Purpose |
|---|---|
| `label` | Short nickname, e.g. "Work", "Voice clone". Shown everywhere next to the username. |
| `loginMethod` | `password` \| `google` \| `github` \| `other-sso`, plus `ssoAccount` (which Gmail). For "Sign in with Google" sites. |
| `lastUsedAt` | Set when the item is opened or copied (later also on autofill). Sorts accounts on the same site. |

The Add and Edit forms get these fields. List rows show the label. Items without a `url` should be
nudged to add one, because the extension matches sites by URL.

---

## Extension: tech choice and distribution (all free)

- **Framework: [WXT](https://wxt.dev)** with React, Vite and Tailwind. One codebase builds for Chrome/Edge (MV3) and Firefox.
  New folder: `CipherVault/CipherVault-Extension` (its own git repo).
- **Reused:** `src/lib/crypto.ts` (Argon2id via hash-wasm, which needs `'wasm-unsafe-eval'` in the CSP, plus AES-GCM), the `/api/vault` endpoints, Tailwind tokens.
- **Backend change:** add the extension origins (`chrome-extension://<id>`, `moz-extension://<id>`) to CORS. Nothing else.
- **Master Key:** kept in `chrome.storage.session` (memory only, wiped when the browser closes). It never touches disk or the server.
- **Firebase login:** `signInWithPopup` doesn't work in MV3. Use email/password, `chrome.identity.launchWebAuthFlow`, or hand the token over from the logged-in web app.

| Channel | How | Cost |
|---|---|---|
| Chrome / Brave (own use) | `chrome://extensions` → Developer mode → Load unpacked | Free (Web Store needs a $5 fee, skipped) |
| **Firefox, desktop + Android** | addons.mozilla.org, listed or unlisted. Signing is required even for personal use. Upload source code and build steps, because the bundle is built. | Free |
| Microsoft Edge | Edge Add-ons store | Free |

**Firefox for Android supports extensions**, so this also gives phone autofill. Chrome for Android doesn't.
Both stores need a privacy policy URL, so add a `/privacy` page to the Netlify site.

---

## Extension phases

### Phase 1: Popup
Login, unlock with Master Password, search the vault, copy username and password (behind the PIN, same as the web app), password generator, folder filter.

### Phase 2: Autofill and account picker
- A content script finds login forms and shows a CipherVault icon in the field.
- The card lists **every account for this domain** with label, username and "last used" (most recent first).
- Fills **only on exact domain match and only after a user click**, never silently, to block phishing and clickjacking.
- After login, a small badge shows "Logged in as: **Work**".
- For `loginMethod = google`, show a reminder ("this account uses abd.work@gmail.com") instead of filling.

### Phase 3: Save and update prompt (the LastPass fix)
Matching is **domain + username**, never domain alone.

| Situation | Action |
|---|---|
| Same domain, same username, same password | Do nothing |
| Same domain, same username, new password | Ask: "Update password for **<label / username>**?" |
| Same domain, username not in vault | Ask: "Save as **new account**?" with a folder picker. Never touch other items. |

Never auto-update. If the vault is locked, keep the pending save in memory and ask after unlock.
On `autocomplete="new-password"` fields, offer a generated password. Tell users to turn off Chrome's built-in "Save password?" prompt so the two don't clash.
Hard sites (multi-step logins like Google, unusual SPA forms) get fixed site by site over time.

### Phase 4: Publish
Firefox build, AMO submission (with source code), Edge submission, `/privacy` page.

**Open decision:** should autofill ask for the PIN every time, or only need the vault to be unlocked?

---

## Effort estimate (coding time, not money; money cost is zero)

One "session" is roughly one working sitting with Claude Code (about 1–2 hours including the owner's testing).

| Phase | Sessions | Rough total time | Hard part |
|---|---|---|---|
| 0: finish folder redesign | less than 0.5 | 15–20 min | none |
| A: label, login method, last used | 1 | 1–2 h | migration-free, simple |
| 1: WXT setup + popup | 1–2 | 3–5 h | Firebase auth inside the extension |
| 2: autofill + account picker | 2 | 4–6 h | detecting forms on varied sites |
| 3: save/update prompt | 2 | 4–6 h | knowing when a login really succeeded |
| 4: publish (Firefox/Edge) | 1 | 2–3 h + store review wait (days) | store paperwork |
| **Total** | **about 7–9** | **about 15–25 h** spread over several days | |

Phases 2 and 3 never fully finish. Expect small per-site fixes after release.
**Smallest useful stop:** Phase 0 + A + 1, about 5–7 h. That already removes the need to open the website just to copy a password.
