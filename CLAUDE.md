# Portfolio site — SB Karthik (08Bekfast.github.io)

Personal portfolio at https://08bekfast.github.io, built from the `main`
branch of this repo by GitHub Actions (`.github/workflows/deploy.yml`). This
file is the project's memory: every new Claude session on this repo reads it
first. Keep "Open items" and "Decisions log" up to date when things change.

## Who it's for
- Owner: SB Karthik — ECE undergrad at RV College of Engineering, Bengaluru
  (2024–2028), embedded systems / PCB design, Formula Student EV battery
  electronics, event photographer, high-altitude trekker.
- Audience: recruiters, professors, club/team leads. Many will give it ~10
  seconds on a phone. Who he is + best work must be clear on the first screen.

## Non-negotiables
- **Standard navigation.** No gimmicky controls, no scroll-jacking, no
  gates. The impression comes from grid precision, typography, spring motion
  and small details.
- **Not generic.** Banned: purple/blue gradients, glowing orbs, drop-shadow
  bento cards, emojis, "Hi I'm a passionate…" copy, bouncing scroll arrows.
- **Phone first.** Check at 390px and 1440px. Hover effects need a touch
  equivalent or must be optional (the project hover preview is desktop-only).
- **Accessible.** Real text, keyboard navigable, `prefers-reduced-motion`
  respected (MotionConfig reducedMotion="user"), good contrast in all themes.
- **Never publish** his phone number. Email and LinkedIn: only once he
  provides them (see Open items).

## Design direction: "Japanese Editorial × Retro-Tech" (v2)
- Stack: Next.js (App Router, static export `output: "export"`), Tailwind CSS
  v4, Framer Motion, Lucide icons. Fonts self-hosted via @fontsource:
  Plus Jakarta Sans (display/UI, headings tracked -0.03em) and IBM Plex Mono
  (metadata: 11–12px, uppercase, 0.06em — the `meta` utility).
- Themes (CSS variables in `app/globals.css`, switch in the top bar, saved
  in localStorage): `paper` (default), `dark`, `lcd`. Accent `#E84A27` /
  `#FF5722` / LCD ink.
- Spring physics everywhere: stiffness 350, damping 28.
- Pages: `/` (hero + project index), `/work`, `/work/[slug]` (case study),
  `/photos` (photobook + lightbox), `/about`.
- Floating dock (magnifies near the pointer; plain bottom bar on touch) and a
  ⌘K / Ctrl+K command palette (projects, pages, themes, copy email).

## Where to edit
- Name, status pill, email, GitHub, résumé path: `lib/site.ts`.
- Projects and case studies: `lib/projects.ts` (currently PLACEHOLDERS — the
  owner will supply real projects one at a time; see Content below). Each
  project has an SVG diagram in `components/diagram.tsx`.
- Photos: put files in `public/photos/` (≤2400px long side, JPEG/WebP,
  ~300–500 KB) and set `"src": "/photos/<file>"` plus `width`/`height`
  (aspect ratio) in `data/photos.json`. Empty `src` = drawn placeholder.
- Résumé: replace `public/resume.pdf` (a copy without the phone number).

## Content

### Education
- RV College of Engineering, Bengaluru — B.E. Electronics & Communication
  Engineering, Sep 2024 – Sep 2028 (expected). GPA 9.16/10 (as of sem III).
  Coursework: Analog Microelectronic Circuits, Signals & Systems, Digital
  Design, Embedded Systems.
- St. Joseph's Boys' High School, Bengaluru — ICSE Class X, 95.4% (2022).

### Skills
- PCB & circuit design: KiCad, Altium Designer, LTSpice
- Embedded: STM32CubeMX, Keil, MPLAB X — Cortex-M4/M7 (STM32F4, SAM E7)
- Signals & simulation: MATLAB, Simulink — basic DSP, adaptive filtering, PWM
  control
- (Also visible in projects: CAN bus, AutoCAD, Fusion 360, Arduino, MIT App
  Inventor.)

### Projects
1. **NTC Expansion Board — Formula Student EV battery pack** (Team Chimera,
   BMS). v1 May–Dec 2025, v2 Mar–Jul 2026.
   - v1: dual-purpose sensing board for a 7s12p pack: 13-channel NTC
     temperature monitoring + fused cell-voltage tap-offs on one PCB. 13
     thermistors scanned into the pack's ADBMS battery monitor through an
     analog mux with counter-based sequencing, clock & reset from an ATtiny85.
     Schematic, PCB layout, bench bring-up, on-car field testing.
   - v2: re-architected around a per-board STM32F446 that digitises locally
     and streams over CAN to the ADBMS, replacing the analog mux. Authored the
     full schematic (in PCB production).
   - Media: none yet (placeholder).
2. **Distributed CAN Thermal-Control Node Network** (team of 3, Mar–Jun 2026).
   Three STM32 (Cortex-M4) nodes on a shared CAN bus: temperature sensing,
   coolant-setpoint input (potentiometer), fan actuation. Closed-loop control:
   NTC node broadcasts temperature, fan switches above threshold. Bench
   validation in progress. Media: none yet (placeholder).
3. **Miniaturized Eddy Current Separator** (Nov 2024 – Jan 2025).
   Repo: https://github.com/08Bekfast/Eddy-Current-Separator — README has the
   full write-up, a results table (Al 1.25–1.70 m, Cu 1.00–1.60 m, brass
   0.90–1.50 m throw distance), CAD renders in `cad/renders/`, build collage in
   `media/prototype/build.jpg`, and `report.pdf`. Conveyor + high-speed
   permanent-magnet rotor; aluminium extrusion frame; two 3-phase motors,
   15:1 gearbox, 1 HP VFD; load cell + HX711, ultrasonic bin-level sensor;
   Arduino Uno + HC-05 Bluetooth + MIT App Inventor app. Copy (and compress)
   the images into this repo's assets.
4. **Regulated 5V Power Supply (RPS_5V)** — Analog Microelectronic Circuits
   course project. Repo: https://github.com/08Bekfast/RPS_5V (README empty;
   KiCad v1/v2, `schematic.pdf`, production files with BOM). From the
   schematic: AC input → Schottky rectifier → bulk filtering (1000µF, 670µF,
   100µF) with an LC stage → L7805 regulator, with varistor + TVS surge
   protection, LED indicator and test point. Confirm details with owner
   before stating specs.

### Positions of responsibility
- Battery Management Systems Engineer, Chimera Racing Electric (Apr 2025 –
  Jul 2026) — BMS sub-team, battery electronics and sensing PCBs for the
  Formula Bharat 2026 EV.
- Event Photography Head, F/6.3 Photography Club (Jan 2026 – present) —
  event coverage, editing workflows, media delivery.

### Links
- GitHub: https://github.com/08Bekfast
- LinkedIn, email: pending (see Open items).

## Workflow
- Owner mostly works from his phone via Claude cloud sessions on this repo.
- `npm ci && npm run dev` (port 3210) to preview; `npm run build` must pass
  (it writes the static site to `out/`).
- After a meaningful change: check at 390px and 1440px, then commit and push
  to `main`; the Actions workflow builds and deploys automatically.

## Open items (owner to provide)
- [ ] Confirm repo links and details of the 4 projects in
  `src/data/projects.ts` (they are real; links aren't public yet).
- [ ] Real photos into `public/photos/` + `data/photos.json` (decided to host
  them in this repo rather than Flickr/Unsplash).
- [ ] Public email: `lib/site.ts` still says hello@example.com, which is live
  in the dock, the About page and ⌘K "Copy email".
- [ ] Résumé: `public/resume.pdf` is a stand-in page.
- [ ] Bio paragraph — leave a clear placeholder.
- [ ] Flickr album link (+ a free Flickr API key, which is OK to be public).
- [ ] LinkedIn URL; which email to show publicly.
- [ ] Trek list: name, max altitude, year, photo.
- [ ] Photos/clips for the NTC board and the CAN node rig.
- [ ] Any other projects not on the resume.
- [ ] Whether to link a resume PDF (a copy without the phone number).
- [ ] "Hardest part" for each project (placeholders in the case studies).
- [ ] RPS_5V: confirm the specs shown (taken from the schematic's own spec
  table: 9–12 VAC in, 5.0 V ±4 %, 1 A max) and any measured results.
  Note: 670µ in the BOM is the inductor L1, not a capacitor.

## Decisions log
- 2026-12-06: Direction "Summit System" chosen (retro Mac + altitude).
  Photos on Flickr, embedded. Plain HTML/CSS/JS on GitHub Pages.
- 2026-12-06: v1 built and pushed. Structure: `index.html`,
  `assets/css/site.css`, `assets/js/site.js`, data in `data/photos.json`
  (Flickr: fill `flickr.apiKey` + `flickr.albumId` and the gallery switches
  over automatically) and `data/treks.json`. Fonts self-hosted from
  @fontsource: Pixelify Sans (UI/headings) + Atkinson Hyperlegible (body),
  OFL licences in `assets/fonts/`. Images: full `*.webp` + pre-generated
  1-bit `*-1bit.png` (ImageMagick Floyd–Steinberg) swapped in on scroll.
  Camp altitudes (decorative): Base 3,400 → Camp I 4,200 → II 4,900 →
  III (Photos) 5,400 → IV (Treks) 5,800 → Summit (Contact) 6,100 m; edit
  `data-alt` on each section and the profile labels together.
  Sound is off by default (speaker toggle in the menu bar, remembered).
  Easter eggs: ▲ menu "About This Site"; clicking the altimeter; Konami
  code or typing "1bit" toggles a pure 1-bit mode.
  Placeholders are marked with ✎ (search "PLACEHOLDER" in index.html).
- 2026-12-12: Replaced v1 with v2 "Japanese Editorial × Retro-Tech"
  (Next.js + Tailwind + Framer Motion, static export deployed by GitHub
  Actions). v1 (Summit System, plain HTML) is in git history at c469766.
  Owner asked to keep placeholder projects for now. Photos to be hosted in
  this repo instead of Flickr.
- 2026-12-13: Replaced v2 with v3 "Classic Mac OS desktop" (Next.js 16 +
  Tailwind v4, static export, same GitHub Actions deploy). Source is in
  `src/`; content lives in `src/lib/site.ts`, `src/data/projects.ts`,
  `src/data/photos.json` + `public/photos/`, `public/resume.pdf`. Flagship
  app is ISP_Pipeline.app (`src/lib/isp.ts`). Phones get Plain View
  automatically. v2 is in git history at fac5757, v1 at c469766. Owner asked
  to keep only this version as the working copy. Photos are procedural
  placeholders (`scripts/gen-photos.py`) until real ones are added; email and
  LinkedIn in site.ts are placeholders.
- 2026-12-22: Owner wants to KEEP the v3 classic Mac desktop and build on it,
  plus a short "sit down and log in" motion intro (camera goes into the
  screen). Plan and phases in `docs/HANDOFF-v4.md`.
- 2026-12-22: CORRECTION: the four projects in `src/data/projects.ts` (Camera
  ISP, BMS, SAME51 Ethernet, STM32 CAN node) are the owner's real projects.
  Never remove or replace them without asking. Their repo links aren't
  publicly reachable yet (private or renamed?): ask him.
- 2026-12-23: Deployed the v4 pass: three.js intro film
  (`src/components/intro/`, first desktop visit only, skippable, Special ›
  Replay Intro), four simulated instruments (Pack_Monitor, CAN_Scope,
  DMA_Ring, Pixel_Stream), About This Karthik window, Shut Down, deep links
  (`/#bms`), share image. Departs from HANDOFF-v4 on purpose: real 3D rather
  than 2.5D, about 7 s, and sound + CRT stay ON because the owner asked for them.
- 2026-12-23: Owner decisions. RPS_5V added, using only figures from its public
  repo and schematic. The NTC board IS the BMS project and the CAN thermal nodes
  ARE the CAN project: do not add them separately. Project specs and debugging
  notes are still drafts; the owner will fact-check them one project at a time,
  starting with the ISP. Until then leave the text as it is. The owner will
  supply real hardware material for the CAN board.
- Email and LinkedIn are empty in `src/lib/site.ts` (hidden) until supplied.
