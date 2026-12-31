# "Lalo Segovia" Hair Salon — Frontend Monorepo

[![CI](https://github.com/eduardoandr3s/peluqueria_citas_frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/eduardoandr3s/peluqueria_citas_frontend/actions/workflows/ci.yml)

🇬🇧 English | [🇪🇸 Español](README.es.md)

Frontend monorepo for a hair salon booking system: an **admin panel** (Angular) and a **customer mobile app** (Ionic + Capacitor) that share models and HTTP services through a common library. It consumes the REST API of the [peluqueria_citas](https://github.com/eduardoandr3s/peluqueria_citas) backend.

## Live Demo

| App | URL |
|-----|-----|
| Admin panel | https://peluqueria-citas-prod.web.app |
| Customer app (web build) | https://peluqueria-citas-app.web.app |

> The backend runs on Render's free tier and **sleeps after 15 minutes of inactivity**: the first request may take ~30-60 seconds. Stripe runs in **test mode** — use card `4242 4242 4242 4242` with any future date and CVC. You can register a new account directly from the customer app.

## Tech Stack

* **Angular 21** — the admin runs **zoneless** (no `zone.js`, signal-based change detection); both apps use signals throughout
* **Tailwind CSS v4** (admin styling, no component library)
* **Ionic 8 + Capacitor 8** (customer mobile app, ready to package for Android)
* **Stripe.js / Payment Element** (card payments in the mobile app)
* **Capacitor Native Biometric + Preferences** (biometric login with secure token storage)
* **Capacitor Camera** (profile photo from the camera or the gallery, with permission handling)
* **Capacitor Filesystem + Share** (saving the PDF receipt and opening it through the system share sheet)
* **Client-side image resizing** (`packages/core/src/utils/imagen.ts`, via `createImageBitmap` + canvas) so a phone photo fits the backend's 2 MB limit without spending server CPU
* **npm workspaces** (monorepo: admin + `packages/core` + `mobile`)
* **Vitest** (unit tests, 809 in total)
* **GitHub Actions** (CI: tests + production builds of both apps on every push and pull request)
* **Firebase Hosting** (multi-site deployment)

## Structure

```
peluqueria_citas_frontend/
├── src/                       # Admin app (Angular 21 zoneless + Tailwind v4)
│   ├── app/features/
│   │   ├── auth/              # Login, password recovery and reset
│   │   ├── bloqueos/          # Closed days (holidays and one-off closures)
│   │   ├── citas/             # Appointment management (calendar, payments, barber selector)
│   │   ├── dashboard/         # Statistics dashboard (CSS-only charts)
│   │   ├── galeria/           # Work gallery: multi-upload, ordering and titles
│   │   ├── inicio/           # Entry redirector: each role to its own screen
│   │   ├── peluqueros/        # Barbers: profile, commission and linked account
│   │   ├── produccion/        # Sales and commission (own, or the whole staff's)
│   │   ├── perfil/            # "My profile": own details and profile photo
│   │   ├── servicios/         # Service catalog CRUD (incl. the photo modal)
│   │   └── usuarios/          # User management (roles, search, reactivation)
│   └── app/shared/
│       ├── cita-detalle/      # Appointment detail, opened from the dashboard
│       ├── date-picker/       # Month grid that disables closed days
│       └── lista-modal/       # Searchable, incrementally-scrolled list modal
├── mobile/                    # Customer app (Ionic 8 + Angular + Capacitor)
│   ├── assets/                # Icon sources + LEEME.md (how to regenerate them)
│   ├── scripts/               # Icon composition and PNG optimisation
│   └── src/app/
│       ├── agendar/           # Booking: service, date, barber and slot selection
│       ├── auth/              # Login / registration / password recovery
│       ├── asistente/         # Assistant chat (also reachable without a session)
│       ├── contacto/          # Salon address, phone and email
│       ├── equipo/            # The team with their public CV: who is who before booking
│       ├── galeria/           # Work showcase: thumbnail grid and viewer
│       ├── core/              # Biometric login, secure token storage, camera
│       ├── mis-citas/         # Appointment history with status and payment badges
│       ├── pago/              # Stripe Payment Element checkout with polling
│       ├── perfil/            # Profile, profile photo and biometric settings
│       └── servicios/         # Service catalog with photos
├── packages/core/             # @peluqueria/core — shared library
│   └── src/
│       ├── models/            # Interfaces: Cita, Servicio, Usuario, Pago, Peluquero, DiaBloqueado, Estadisticas, GaleriaFoto
│       ├── services/          # HTTP services for every API resource + token storage
│       ├── utils/             # ISO dates, image resizing, money formatting and downloads
│       ├── auth.guard.ts      # Route guard
│       └── jwt.interceptor.ts # Attaches the JWT and handles refresh
└── package.json               # npm workspaces (packages/*, mobile)
```

## Apps

### Admin panel (`src/`)

Management panel for the salon owner:

* Appointment management: calendar with filters, pagination, booking/rescheduling with **live availability slots**, optional **barber selector**
* **Appointment closing** (done / no-show / cancelled) with notes and an "I already told the customer" flag. It goes through its own endpoint rather than the usual PUT: closing freezes the amount and the commission into the appointment, and the PUT answers 400 for those states so no completed appointment is left without a frozen price. Marking an unpaid appointment as done **warns that it will not count towards sales** until it is collected — at the point where something can still be done about it
* **Sales and commission**: amount sold, collected and commission per barber, with per-service and monthly breakdowns and a whole-staff comparison. It only adds up work that is **done and paid**; done-but-unpaid is reported separately so it never drops out of sight
* **`PELUQUERO` role**: signs into the same panel with their schedule and their sales, and nothing from administration. The menu, the buttons and even the requests change with the role: as a barber the user list is not requested at all, since that ADMIN-only 403 inside the screen's `forkJoin` would take the appointments down with it
* Payments: manual payments (cash/transfer), Stripe payment status, refunds
* **Statistics dashboard**: appointments by status, revenue by payment method, top services and new customers, with range selector (month / last 30 days / year) — charts built with plain `div` + Tailwind, no chart library, keeping the app zoneless
* CRUD for services and users (search, soft delete and reactivation). **The role is picked from a dropdown inside "Edit"** and is read-only in the listing: as long as it was a "make/remove admin" toggle it rendered a barber as if they were an administrator. The dropdown spells out what each role can do, warns that changing it signs that account out everywhere, and is disabled on your own account — the silly way to lock yourself out of the panel. The role does not travel in the user `PUT`: it has its own endpoint because it invalidates that account's tokens, so it is sent separately and only when it actually changed
* **Barbers**: on top of the CRUD, the **commission percentage** with **per-service exceptions** (a dye job does not pay like a haircut) and the **linked account** the professional signs in with. The screen never offers to link a customer account: the backend rejects it, and without the role the owner of that profile would not see a single appointment
* **Closed days**: block a holiday or a one-off closure (with a reason) and unblock it. Closed days — Sundays included — render as **unselectable** in the booking calendar, so a day with no available times can no longer be picked
* **Catalog photos**: upload, replace or remove a photo per service from a modal, resized in the browser before uploading
* **Public stylist CV**, in two places and with **one shared form**: the "CV público" tab on the profile (for the admin, on any professional) and the "Mi CV público" block in "Mi perfil" (for the stylist, with the `PERFIL_CV_EDITAR` permission). Duplicating it would guarantee they drifted apart one day, and with them what counts as a valid specialty. Specialties are added one at a time as tags, and the two things the server rejects are flagged **before spending a request**: a comma inside a tag (it is the separator they are stored with) and the same tag twice. **An empty field clears it**, because the block is replaced whole: it is the only way to remove a bio that no longer applies. The photo goes in its own request and saves when picked, not when "Guardar CV" is pressed: merging them would mean re-uploading the image every time a comma is fixed. The **"Team" order** lives on the profile and not in the CV, because putting yourself first displaces your colleagues
* **The business** (under "Configuration"): what this salon is called, how to reach it, which logo and brand colour it uses, and **what time it opens**. The timetable lived in the server's configuration and the name and phone number were written into the mobile app's code: changing them meant touching the deployment and restarting, or rebuilding and reinstalling the APK. The timetable here is the **fixed weekly one** (opening time, closing time and the weekdays it never opens); public holidays and one-off closures are still "Closed days", which go by date. What is **not** here because it belongs to the installation rather than the business: the email sender and the Stripe keys.
* **Modules** (under "Configuration"): what this salon actually does. There are nine: commissions, payments with their three methods, gallery, team CV, sales and email reminders. A module switched off **disappears for everyone, administrators included** - that is the difference from a permission, which only narrows what a role may do - and the backend answers 409, not 403: it is not "you may not", it is that here it does not exist. Payment methods hang off "Pagos": switching the parent off switches them off, and switching them all off switches the parent off, because charging left "on" with no way to charge would be a screen that lies. Before saving, it spells out **what is lost**: switching payments off changes what sales mean (they start counting appointments that were done even if no payment is recorded), and that cannot be discovered afterwards by staring at a zero. Nothing is deleted: stored rates and frozen history stay where they are. Plus the **start-up profiles**, which get a newly arrived salon's set of modules ready instead of switching them off one by one: a profile describes the complete state - anything outside it is switched off - and the screen shows the list of what is about to be switched off first, because it cannot be one click away.
* **Work gallery** (under "Configuration"): the screen belongs to the whole staff, not just the admin. Every photo says **whose it is** — "Subida por ti", by name, or "De la peluquería" when it has no owner — and what is offered on top of it depends on the role's permissions: uploading, editing and deleting **their own**, touching someone else's, and reordering, which is separate because moving one photo renumbers everyone's grid. An ADMIN touches any of them. Hiding a button is not security: the backend decides, comparing ids and not names. Plus: **multi-file upload**, editable titles and manual ordering with ↑/↓ — two buttons instead of drag and drop: 90% of the value for 10% of the code. Each file yields **two sizes in the browser**, the image and a thumbnail, uploaded in the same multipart request: the server has 0.1 CPU in production. Uploads run **sequentially**, because the order they are stored in is the order clients will see. Moving a photo **renumbers the grid** and only sends what actually changed position; swapping the two `orden` values would be one request fewer but would move nothing when both photos share the same number
* **"My profile"** screen with the admin's own details and profile photo, plus a real avatar in the header. Avatars are deliberately **not** shown in the user listing — the signed URL is requested only when opening a user's card, so browsing users costs no signing round-trips
* **PDF receipt** per payment from the revenue breakdown. The file is fetched with `HttpClient` as a blob and not through a plain `<a href>`: the endpoint requires the JWT, which the interceptor adds, so a direct link would just get a 401
* Login with JWT + rotating refresh tokens, password recovery

### Customer mobile app (`mobile/`)

Ionic app for the salon's customers:

* Registration, login and password recovery
* Booking flow: pick a service, a date, optionally a **barber** ("Any" by default) and a free slot. The calendar (`ion-datetime` with `isDateEnabled`) **greys out Sundays and closed days**, so they cannot be selected
* **Online card payment** (Stripe Payment Element) with automatic status polling, plus appointment history with payment badges
* **Biometric login** (fingerprint/face) storing tokens in secure native storage
* **`returnUrl` on the login screen**, which is what lets you sign in without losing what you were doing: **the guards set it when they bounce for a missing session** — so a session that expired on "My appointments" returns there and not to the home screen — and so does "El equipo", which is public. It is **validated**, because a destination arriving in a parameter is an open redirect if unchecked: only internal routes are accepted — a single leading `/`, never `//host`, a scheme, or a backslash, which some browsers treat as the other one — and both the login itself (it would loop) and the root (not a destination) are rejected. The validation lives in the core (`rutaInternaSegura`) because both apps need the same thing. **Both** entry doors honour it, the form and the fingerprint. A bounce **by role** deliberately saves no destination: there is no missing session there, that place is simply not theirs, and saving it would only bounce them again. And on sign-in the destination is checked as reachable for that role: obeying blindly would land on the screen the other area's guard is about to reject
* **Profile photo from the camera or the gallery**, with permission handling: if both camera and gallery are denied the app says so instead of failing silently, and cancelling the picker is treated as a cancellation, not an error. In the browser the plugin falls back to a file picker, so the same screen works without a device
* **PDF receipt** of a paid appointment: the file is written to the cache directory and opened through the **system share sheet**, which is what offers "Save to Files", "Open with…" or sending it on — the WebView has no downloads folder and no PDF viewer. In the browser it degrades to a normal download, so the same screen works as a PWA
* **Conversational assistant** in its own tab: ask about services, prices, opening hours or whether a day has a free slot, and the backend answers by querying the real data through tool calling. Three decisions:
    * **It is the only screen besides login reachable without an account.** Its endpoint is public because people ask about prices *before* registering, and all of `/tabs` requires a session — so besides the tab there is an `/asistente` route **outside the guards**, linked from the login screen. Without it no client would ever exercise that backend design. The routing spec asserts it carries no guards and is declared before the wildcard.
    * **The conversation lives in memory only.** The backend is stateless: the history is resent on every turn. Leaving the screen clears it, which is right here — there is nothing worth persisting, and nothing that was asked is left on the device. The history is trimmed to the **10 most recent turns** (not the first ones: the context needed to understand "and Thursday?" is what was just said), which is what the backend accepts and what stops each new message from costing more tokens than the last.
    * **Each error status says something different**, because the customer has to be able to act on it: **429** means wait, **503** means retrying won't help and offers the phone number, **404** means the assistant is not deployed on that backend, and no connectivity is said plainly. If the request fails the question **stays on screen** so it doesn't have to be retyped.
* **"El equipo"**, with each professional's CV: photo, bio, specialties as tags, years in the trade and their Instagram. Reached from the **Services header**, next to the gallery - it is a shop window, and inside the booking flow only someone who had already picked a service and tapped "Reservar" would find it, which is too late to be useful - and also **from the work area**, so staff can check from their own phone how a CV looks (read-only there: the arrow goes back to `/admin` and no appointment is offered, because booking lives in `/tabs` and their guard would bounce them). Beyond that, same screen: **from the booking flow** — and you come back with the person already selected, carrying over whatever service was chosen, which was the point — and **from the login screen**, via a link, for someone who has no account yet. That second entry is why the CV is public: `GET /api/peluqueros/publicos` is read **without a token** and publishes nothing from the account and no commission, and inside `/tabs` (which requires a session) only registered users would ever benefit, so the route also exists **outside the guards**, like the assistant's. The only difference between the two entries is where the buttons lead, decided by the session and not the route: with no account you cannot book, so the action is to sign in, and the back arrow does not point at a guarded route. And **the choice survives the login**: the button goes to `/auth/login?returnUrl=/tabs/agendar?peluqueroId=…`, carrying the service over if one was already chosen, so signing in lands straight on booking with that person selected. The return URL is built with `createUrlTree` rather than by concatenation, so the Router encodes the params and there is only one way to spell the same route. Only active profiles appear, **in the order the admin set**, with the name as tie-breaker; a profile with no CV shows just the name, and with no photo it renders the initial rather than a broken box
* **Work gallery**, which on opening a photo **signs the work** ("Trabajo de Ana") when that photo has an owner; the salon's own photos are left unsigned. Reached from the Services header rather than as a sixth tab (the bar already has five and one more gets cramped). The grid always renders the **thumbnail**, with `loading="lazy"` and a fixed height so it does not jump while loading, and the full-size image is fetched only when a photo is opened: it is the only screen that loads many images at once, and the free storage plan's limit is bandwidth
* For staff, the work area has its own tab bar: **schedule** (closing appointments from an action sheet, with the notes and the "won't count towards sales" warning right in the dialog) and **sales**. A barber sees neither the services management tab nor the users tab, and their routes bounce back to the work area in a single hop. Instead they get a **read-only «Servicios» tab**: the very screen a customer sees, with photos, prices, descriptions, duration and search, but without «Agendar» or the header shortcuts, which belong to the customer area and whose guard would bounce them. The admin does not get it, since their «Servicios» tab already is the management screen
* **Contact screen** with the salon's address, phone number and email. Phone and email are `tel:` and `mailto:` links, which Capacitor hands to the system dialler and mail client instead of opening them inside the WebView. **The address opens the phone's default maps app** (Google Maps, Waze or any other, or the system chooser when none is set as default) and, when there is no maps app at all, **Google Maps in the browser**. On the web it opens Google Maps in a new tab
* Built with Capacitor: the same codebase deploys as a web app today and packages as an Android app (`appId com.segovia.peluqueria`), with its own launcher icon and splash screen

### Shared library (`packages/core`)

`@peluqueria/core`, consumed by both apps:

* `models/`: TypeScript interfaces for every API resource (`Cita`, `Servicio`, `Usuario`, `Pago`, `Peluquero`, `DiaBloqueado`, `Estadisticas`, `GaleriaFoto`, `Produccion`) and their enums
* `services/`: one HTTP service per resource (`CitaService`, `PagoService`, `PeluqueroService`, `ProduccionService`, `DiaBloqueadoService`, `EstadisticasService`, `GaleriaService`, ...) plus `AuthService` and token storage
* `guards/`: `authGuard`, `adminGuard` and `staffGuard` (ADMIN or PELUQUERO). The work area's door is `staffGuard` and admin screens repeat `adminGuard` on their own route: hiding a link is not security, but showing a locked door is a broken panel. All three distinguish **why** they bounce: with no session they go to the login carrying the destination in `returnUrl`, and a stylist reaching an admin-only screen goes to `/inicio` — they are not missing a session, they are missing the role, and sending them to the login would ask for credentials they already have. A client does return to the login from `staffGuard`: the whole panel is not for them and there is no screen of theirs to go to
* **The panel login lets the whole staff in, not just the admin.** It had been requiring `isAdmin()` since before the `PELUQUERO` role existed, so a stylist got "this account has no permissions" and was signed straight out: half of what was built for them — their schedule, their sales, the gallery and their CV — was unreachable on the web. Now anyone who is `isStaff()` gets in, and sign-in goes through `/inicio` rather than `/dashboard`, because the dashboard lives off `/api/estadisticas`, which is ADMIN-only: sending a stylist there was sending them to a 403
* `utils/fecha.ts`: local-time `YYYY-MM-DD` helpers (`toISOString()` would shift the day in positive-offset timezones)
* `utils/imagen.ts`: resizes an image in the browser before uploading, so a phone photo fits the backend's 2 MB limit using the user's CPU rather than the server's. It only ever **optimises**: if the environment has no `createImageBitmap`, the original is uploaded and the server decides — the helper never blocks an upload
* `utils/precio.ts`: money formatting, one implementation for both apps. It exists because the format used to come from two places — the `number` pipe, which depends on the `LOCALE_ID` each app registers, and `toFixed(2)`, which always prints a dot — so the same price rendered as "15.00 €" in the panel and "15,00 €" in the mobile app. The separator is pinned to `es-ES` here instead of being left to each app's locale: an amount should not change shape depending on which screen you look at
* `utils/descarga.ts`: turns a blob into a browser download. Needed because files served by the API require the JWT, so they cannot be linked directly; also used as the mobile app's fallback when it runs in a browser
* `jwt.interceptor.ts` and `auth.guard.ts`: JWT handling and route protection shared by both apps

## Getting Started

```bash
git clone https://github.com/eduardoandr3s/peluqueria_citas_frontend.git
cd peluqueria_citas_frontend
npm ci                     # installs all workspaces (root, core, mobile)

# Admin → http://localhost:4200
npx ng serve

# Customer app → http://localhost:8100
cd mobile
npx ng serve --port 8100
```

Both apps expect the backend at `http://localhost:8080/api` in development (see the [backend README](https://github.com/eduardoandr3s/peluqueria_citas) to start it, e.g. with `docker compose up`).

### Configuration

| File | Setting | Description |
|------|---------|-------------|
| `src/environments/environment*.ts` | `apiUrl` | Backend base URL (dev: `http://localhost:8080/api`) |
| `mobile/src/environments/environment*.ts` | `apiUrl`, `stripePublishableKey` | Backend URL and Stripe publishable key (`pk_test_...`) |
| `firebase.json` | `connect-src` in both content policies | Same origin as the production `apiUrl`; a test fails if they differ |

## Tests

**809 Vitest tests** run in CI on every push, followed by production builds of both apps:

| Suite | Tests | Covers |
|-------|-------|--------|
| Admin + core (`npx ng test`) | 449 | Feature components (citas, bloqueos, usuarios, servicios, peluqueros, produccion, perfil, dashboard, galeria, auth), the closed-day date picker, the searchable list modal, client-side image resizing, receipt download, the assistant client, and every core service, guard and interceptor. What is tested about the `PELUQUERO` role is mostly what it does **not** do: never requests the user list (that 403 would take the appointments down), never shows the cash or delete buttons, and never has menu links its own guard would reject. **Configurable permissions** are covered both ways: switched off, neither «Pago manual» nor «Reprogramar» appear; switched on they do, and only the one that was switched on; and an ADMIN sees both with the whole matrix off, because they never go through it. The **gallery** covers the per-owner split: a hairdresser with no permissions sees it with no actions at all, with the own-photos one they manage theirs and not a colleague's (nor the ownerless ones), with the someone-else's one it is the other way round, and being able to edit grants no right to reorder. The **public CV** covers the editor shared by both screens (a tag with a comma is rejected before spending a request, the same tag in different case is not repeated, a new CV rebuilds the form — otherwise the modal would show the previous profile's — and saving sends the whole block with `null` for what was cleared, which is the only thing that deletes), «My profile» (an account with no profile does not see the block, without the permission it is read-only, and the CV photo is not the account avatar) and the panel's profile tab (the CV comes nested in `/gestion`, saves with its own button rather than with the profile, and the «Team» order lives in the profile because it displaces colleagues). **Modules** are covered for what a permission cannot do: with no payment method at all, «Pago manual» never appears **not even for an ADMIN**, the modal offers only the enabled methods with an existing one preselected, with commissions off the column disappears from sales and from the profile and saving sends no rate and touches no exceptions, with payments off no warning claims the appointment will not count (there it does), and on the modules screen itself: only what changed is sent, what is lost is spelled out before saving, and a parent with no enabled children - or a child under a disabled parent - is flagged as not applying. Plus the core service: before the first response everything counts as on (hiding it all would make a network glitch break the panel), that a menu entry governed by a module **disappears for an ADMIN too** (sales and gallery), that without the team module there is no CV tab on the profile and no block on "My profile" - and there it is not even requested, because the endpoint answers 409 - and **a sleeping backend never stops the app from starting** - it waits two seconds at most and the request stays alive to correct itself - plus **asking again when the page comes back to the foreground**, which is what makes switching a module off reach the phone without killing the app |
| Mobile (`cd mobile && npx ng test`) | 360 | Booking flow (incl. barber selector and disabled closed days), Stripe payment page, biometric login and token storage, camera and profile photo, PDF receipt (share on device, download in the browser), appointment history, contact screen, the assistant chat (per-status error mapping, history trimming), the work gallery and its authorship line, appointment closing with its paid/unpaid warnings, own sales and the staff comparison, configurable permissions in an appointment's action sheet, taking cash or bank-transfer payment from the phone (still offered once the appointment is closed, because the natural order is to close it and charge afterwards), and the tab routes and guards. The **«Team» screen**: it comes from the public route and not the token-gated listing, respects the order the ADMIN set without reordering on its own, writes the years in singular or plural and hides them at zero, builds the Instagram link from the stored handle, the round trip from booking does not lose the already-selected service, and **with and without an account**: with no session the button leads to the login **with the destination in `returnUrl`** (carrying the service over if one was chosen), the back arrow does not point at a guarded route, and the listing loads all the same because the endpoint needs no token. The **`returnUrl`** is covered both ways: a client lands where the URL said, through both doors (form and fingerprint), and a destination outside the app is **not obeyed** — no leading slash, protocol-relative, with a scheme, with a backslash, or looping back to the login. The **guards** are covered for all four that require a session saving the destination with its params, the root not being saved because it is not a destination, and a bounce by **role** saving nothing. Plus the per-area split: a client is never sent to the work area nor staff to the client one, but what belongs to neither (`/pago/:id`, `/equipo`, `/asistente`) works for both. The routes are checked for the public one existing outside `/tabs`, guard-free and before the wildcard; and the **login** is checked against its template for still carrying its two account-free exits (the team and the assistant), because the link **is** the mechanism: removing it would break neither the compiler nor any other test, and those routes would become unreachable. The **assistant** is checked for having a way out: with no account the arrow leads to the login, with a session to its own area (`/tabs` or `/admin`, whichever its guard will not bounce), and inside the tabs it is not drawn at all, because there the bottom bar already is the way out; against the template too, and for the same reason. **Modules**: with no payment method there is no «Cobrar» even for an ADMIN, the radios are only the enabled methods with the first preselected, closing an appointment with payments off carries no "will not count" warning, a `null` commission prints no "NaN €" and does not break the comparison total, and the payment route is closed by a guard because the URL can be typed by hand. The phase-7 modules are covered where they are **the only way in**: the two icons in the Services header are checked **against the template** (removing them would leave the gallery and the team unreachable), the login link to the team drops on its own while the assistant one stays, the sales tab disappears from the phone, and `/equipo` still requires no session even though it now carries its module guard. **«El equipo»** now also covers staff: they go back to `/admin` rather than to booking (their guard bounces that route) and are not offered an appointment, because for them the screen is a shop window. And of the **staff catalogue**: the tab is checked on the template because it is their only way in (it sits between «Mi producción» and «Perfil», stays there without the sales module, and the ADMIN bar does not change), the route loads the very screen the customer sees rather than a copy, management stays behind `adminGuard`, and on that screen staff see the same data without «Agendar» or the header icons, while the customer loses nothing. And of the **Contact address**: in the app it is handed to the system as a location so the default maps app opens it, and when there is none or the plugin fails it ends up in Google Maps in the browser, because tapping it must never do nothing; on the web Google Maps opens in a new tab **with no `await` before it**, because outside the user gesture the popup blocker would swallow it; what gets searched is the address on screen, with no stray comma when the street or the town is missing; and the tappable row is checked on the template, because the `(click)` is the mechanism |

```bash
npx ng test --watch=false            # admin + core
cd mobile && npx ng test --watch=false   # mobile
```

> One rule for the mobile suite: **two spec files must never `vi.mock` the same module.** The `@angular/build:unit-test` builder bundles the specs, so the mock registry is shared — when two files register a factory for the same module only one survives and the other silently gets the first one's doubles. It does not reproduce locally, only on CI's 2-core runner, so a green local run says nothing about it. Specs that need the same double live in the same file.

## Build & Deployment

Both apps are deployed to **Firebase Hosting** as separate sites of the same project (`firebase.json` multi-site: target `admin` → `dist/peluqueria-frontend/browser`, target `app` → `mobile/www`):

```bash
# Admin
npx ng build

# Customer app (web build)
cd mobile && npx ng build --configuration production && cd ..

# Deploy both sites
firebase deploy --only hosting
```

### Content Security Policy (CSP)

Both sites send a `Content-Security-Policy-Report-Only`, each its own, from `firebase.json`. It is **report-only**: nothing is blocked, and whatever would be shows up in the browser console. It is not collected anywhere, so it has to be checked with the console open and in a profile without extensions, which trigger warnings of their own.

* **It only affects the web.** The APK serves the files from the phone and never receives the header.
* **The admin panel does not allow Stripe** and the app does, because payment only exists in the app.
* **`inlineCritical` is off** in both `angular.json` files: with it, Angular loads the CSS from an `onload` in the page, and an enforcing policy would leave the site unstyled.
* **To enforce it**, just rename the header to `Content-Security-Policy`, after going through both sites with no warnings, 3D Secure payment included.

To see it locally once built: `firebase serve --only hosting`.

To package the customer app for Android (Play Store):

```bash
cd mobile
npx ng build --configuration production
npx cap add android     # first time only
npx cap sync android
npx cap open android    # opens Android Studio to build the AAB
```

The launcher icon and splash screen are generated from the salon's logo with `npm run assets` (inside `mobile/`). **Read `mobile/assets/LEEME.md` first**: the tool overwrites a few hand-made decisions on every run, and the splash is a single XML drawable rather than the 26 bitmaps it produces — leaving both in place is a duplicate resource and the build fails.

## Backend

The REST API (Java 21 + Spring Boot 4) lives in [peluqueria_citas](https://github.com/eduardoandr3s/peluqueria_citas): JWT auth with refresh tokens, appointments with per-barber availability, Stripe payments with signed webhooks, image storage on Supabase Storage validated by magic bytes, statistics, email reminders, a work gallery, a `PELUQUERO` role with sales and commissions, and a 542-test suite (unit + Testcontainers).

---
*Developed by Eduardo Andres Segovia Roman.*
