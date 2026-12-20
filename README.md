# Mill Prime Tiny

A small alternative of Mill Prime for normal use cases (based on Ledgerly 1.1).

## Run locally (quick)

Needs Node.js 22.14+ only. PostgreSQL is built in, nothing else to install.

**Shortcut (double-click):**
- Windows: `run-local.bat`
- Mac/Linux: `./run-local.sh`

It installs packages on the first run, builds the web app and opens http://localhost:3000 with a sample business.

**Or with npm:**

| Command | What it does |
| --- | --- |
| `npm run setup` | First time only: install packages and build the web app |
| `npm run local` | Build and start the demo with sample data |
| `npm run local:real` | Build and start a real empty business (set `DEVELOPER_PASSWORD` first, 12+ chars, login name `developer`) |
| `npm run demo` | Start the demo without rebuilding |
| `npm test` | Run the tests |

Real business on Windows PowerShell: `$env:DEVELOPER_PASSWORD="your-strong-pass"; npm run local:real`
Mac/Linux: `DEVELOPER_PASSWORD="your-strong-pass" npm run local:real`

Stop with Ctrl+C. Demo data stays in `.demo`, real data in `.local` (both git-ignored).

---

# Ledgerly 1.1 (full guide)

A single-business accounting and inventory app built with Expo SDK 54, React Native, React Native Web, Express and PostgreSQL 17. The web client and Android app use the same API. The Android app includes a standalone sample business. Connect to the API for shared records and real accounts. The app uses Pakistani rupees, Karachi business dates and a calendar fiscal year.

## Test on a phone

The signed test APK targets ARM64 Android phones. Install the APK from the downloads screen. If Android asks to allow installation from your browser or file manager, allow that source just for this install and turn the permission off afterward.

Choose **Try on this phone**. The app seeds a local electronics shop and opens the developer profile. The phone demo is isolated from PostgreSQL and the browser demo. Sample entries persist until you clear app data or uninstall. The sample is intended for testing only.

- Tap the black notification at the top to see stock warnings and connection status. Tap the avatar for settings, accounts and developer controls.
- Use **Point of sale** or the POS tab to add items, then select **Checkout**. For a sample scan, enter `APX-1032` manually. Add a product barcode through **Inventory → Edit item**. Camera scanning needs camera permission. The web scanner requires HTTPS or localhost.
- For an example, enter a 10% discount and 5% tax. Discounts apply first. Tax is calculated on discounted values and rounded per line. Net sales and cost exclude tax. Input and output taxes use separate accounts. This is a simple exclusive tax model. Confirm local rules with an accountant.
- Use **Warehouses → Add warehouse** to create a second location. Select **Transfer**, choose the source, destination, SKU and quantity. Stock is checked per location and inventory cost uses the business-wide average. Existing inventory starts in Main warehouse.
- In **Reconciliation**, choose a bank and through date. Enter the statement balance, then match ledger entries to unique statement references with signed amounts. Deposits are positive and withdrawals are negative. Unmatch open-period entries if needed. The first release supports manual matching.
- In **Settings → Developer controls**, switch modules on or off. Changes apply across the workspace. The server enforces write restrictions. Hiding screens or export buttons is a UI preference and does not redact the underlying snapshot for trusted users.
- In **Settings → Users**, create a staff, accountant or viewer profile. On the standalone sample, choose the new profile and tap **Preview as user**. Tap the avatar and choose **Return to developer**. This preview does not create server logins. On the server, accounts have passwords and changing roles or disabling a user invalidates their sessions.
- In **Settings → Print settings**, select which invoice fields are visible. Open a transaction to print, save PDF, export Excel or CSV, or draft a text invoice in WhatsApp. The recipient and send action remain under your control. Share PDFs from the Android share sheet. Table exports use their own visible columns and filters.
- In the standalone demo, **Backups** maintains one local snapshot on the first change after a day, or on demand. Restoring it replaces the sample. Server backups are managed separately.

## Try the web demo

Use Node.js 22.14 or newer and npm. Run commands from the extracted project folder as an ordinary user.

```sh
npm ci
npm run web
npm run demo
```

Visit http://localhost:3000 in a browser on that computer. The server starts PostgreSQL on loopback and stores a sample business in `.demo`. It serves the compiled web app and API together. The sample database persists across restarts. Use sample data only. Anyone who can reach demo mode can sign in as its developer. Keep this server on a trusted private network. Do not expose demo mode to the public internet.

- Select **New transaction → Sale**, pick a customer and add an item. On a phone, use the raised + button. The stock preview updates as you change quantity. Overselling is blocked by the server.
- Open a sale or purchase and choose **Create return**. Reduce the quantities or remove lines to return part of the invoice. Choose the correct payment method for the refund.
- Select **Low stock → View all** to see every warning. Tap an item to start a purchase or edit the reorder level.
- Choose **Reports → Trial balance** and switch between four and six columns. Four displays period debits and credits with closing debits and credits. Six also shows opening balances.
- Use the globe for Urdu or English. Most UI text is translated. Names, some validation messages, dates, currency notation, CSV headers and printouts can stay in English.
- Use **Columns** to hide or reorder built-in fields. Add text columns and tap **+ Add** in a cell to enter values. Removing a custom column deletes its values on apply. Layouts are shared by the workspace for each table. Exports use the filtered rows and visible columns. The dashboard summary uses a compact fixed layout on phones.
- Press Ctrl+K or Cmd+K on the web to search for items, contacts, pages and document numbers.

## Start an empty business

Stop the demo and run the normal server. Supply a strong, unique first-run password with the environment variable `DEVELOPER_PASSWORD` (at least 12 characters). The initial login name is `developer`. The server stores a salted scrypt password hash. Changing the environment variable after initialization does not reset the password.

For an empty local database, leave `DATABASE_URL` unset. The regular server uses `.local` and loopback port 55433. The demo uses port 55432. Keep these directories separate, private and outside backups of source code. Leave `LOCAL_DATA` unset outside isolated tests.

For an existing PostgreSQL server, create a **new empty database** with a dedicated owner. Supply a PostgreSQL connection URI in `DATABASE_URL` using the server's secret manager. Use verified TLS for remote connections. The server creates its tables on first launch. Do not put database credentials or passwords in Expo public variables.

```sh
npm ci
npm run web
npm run serve
```

Set `PORT` to change the web/API port from 3000. Put this service behind HTTPS with a trusted certificate. Expose the HTTP service to authorized users only. Keep PostgreSQL private. Serving only the files in `dist` omits the API.

1. Open **Settings → Business details** and set the company name.
2. Add contacts, banks and item categories. Enter a separate SKU for each variant. Each item supports an image under approximately 1 MB.
3. Post purchases to receive stock. Use cash, bank or credit on trade documents. Record customer collections with CRV or BRV against Receivables, and supplier payments with CPV or BPV against Payables. Select the matching contact.
4. Use **Settings → Users** for staff accounts and **Audit log** for the last 200 changes. The database retains older entries.
5. Check reports and back up the database before closing. **Settings → Year closing** posts unclosed profit to retained earnings and locks all dates through the selected December 31. There is no reopen command.

## Android APK

This source includes an Android package ID, app icon and EAS preview profile for future builds. The separately provided test APK is signed with a dedicated test key. A build signed with a different key requires uninstalling the test app first, which removes its local data. For real accounts, the API must be reachable from the phone over HTTPS. Use your own server address. The private Cloud preview uses browser authentication and is unsuitable as a permanent phone API endpoint.

With an Expo account and the dependencies installed, run the following from the project folder.

```sh
npx eas-cli login
npm run apk
```

The first build can prompt to create or link an Expo project and to generate signing credentials. Save the signing key securely for future updates. EAS uploads the mobile project to Expo, builds the APK and provides a download link. On Android install the APK, enter the HTTPS origin without a trailing path and sign in. You can also configure `EXPO_PUBLIC_API_URL` in the Expo build environment. The production profile creates a Play Store app bundle.

For development on a compatible Expo client, set `EXPO_PUBLIC_API_URL` and run `npm start`. To check the Android JavaScript and asset bundle locally, run `npm run android`. That command produces Hermes bytecode without signing or installing a native app.

## Offline use

After the first successful connection, each client stores a local business snapshot when **Offline sync** is on. The web build also caches the app shell using a service worker on HTTPS or localhost. Allow the initial load to complete before testing airplane mode. On a trusted device, try a sale, purchase or voucher with the connection unavailable. Queued records have temporary references. The app retries pending entries when connectivity returns. Tap the notification and **Sync now** for a manual retry. The server checks stock and permissions and deduplicates request IDs. Resolve rejected entries before relying on the balance. Discarding pending changes clears the whole unsynced queue. Returns, transfers, settings and master records require connectivity in server mode. A pending transaction is provisional until accepted by the server.

Use only trusted devices with screen locks and disk encryption. The mobile bearer token is in SecureStore. The web client uses local storage. Offline records and the local sample files are stored in app storage without an additional encryption layer. The local snapshot can remain readable without a connection until the client checks the session again. Do not use shared browser profiles for sensitive data.

## PostgreSQL backup and recovery

The server takes an authenticated AES-256-GCM encrypted logical snapshot at startup if due. It checks hourly for a snapshot older than 24 hours. The developer can disable scheduled copies or start one manually. Snapshots include the workspace, documents, members including password hashes, audit history and deduplication records. They exclude login sessions. The newest 30 are retained locally. The recovery key is generated on the first snapshot. Backups alone cannot recover the data without the key.

With regular defaults, copy `.local/business/backups/` and `.local/business/backup.key` to separately protected storage. With `LOCAL_DATA`, replace `.local` with that directory. Mount persistent storage for the API even if PostgreSQL is hosted externally. Demo server files are under `.demo/sample`. No offsite upload is configured.

To test recovery, point `DATABASE_URL` at a new empty database, set `LOCAL_DATA` to an unused directory and set `RESTORE_FILE` and `RESTORE_KEY` to the absolute paths of a snapshot and its original key. Run `npm run serve`. The restore refuses an existing workspace. Sign in with an original account and confirm balances. Unset both restore variables before subsequent starts. Preserve the original database until recovery has been verified.

## Permissions and accounting assumptions

| Role | Access |
| --- | --- |
| Developer | One account with user management, business details, year closing and all posting permissions |
| Accountant | Documents, master records and shared columns |
| Staff | Sales, contact changes, goods receipts and gate passes |
| Viewer | Read-only |

All roles can read financial reports and export visible records. Restrict this version to trusted users. The server validates posting privileges, locks the workspace during writes and commits a document, its journal, inventory and audit entries together. The app reloads the shared state after a save and checks for updates every minute.

- Journal and inventory amounts use integer paisas. Inventory uses moving weighted-average cost. Purchase returns book differences from the original purchase price to purchase variance. Enter stock movements in chronological order per SKU.
- GRNs and gate passes document physical movements only. Post the matching purchase or sale separately to update quantities and the ledger.
- Credit documents retain their original credit label. Collections and payments affect the contact balance. There is no invoice-by-invoice allocation or ageing schedule. Ledgers show debit minus credit. Cash transactions can appear with zero change to the party account. Item filters exclude unallocated payments.
- Percentage badges compare the selected period to the preceding period. Receivables are a running balance compared with the opening balance. Stock warnings reflect current quantities.
- This version targets a small business. Catalogs, users' table settings and stock are persisted in a PostgreSQL JSONB workspace, with separate document, member, session and audit tables. The client fetches the whole business snapshot. Larger deployments need pagination, separate image storage and finer access controls.
- Before live use, arrange encrypted database backups and test a restore. Review opening balances, closing rules, taxes and invoice requirements with an accountant. This version does not handle statutory tax submission, bank feeds, automatic offsite replication or multi-company consolidation.

## Verification

`npm test` runs the accounting and PostgreSQL integration tests. It starts an isolated local database on port 55699 and a temporary API on port 3699. It checks concurrent sales of the final unit, permission restrictions, duplicate submissions, rollback, restart persistence, encrypted backup recovery, returns, vouchers, stock valuation, warehouse transfers, tax and discount calculations, manual bank matching and period locks.

The source package excludes live database files, sessions, passwords and signing material. Sample photos come from Unsplash. The packaged Inter and Noto Naskh Arabic fonts are distributed through Expo Google Fonts.
