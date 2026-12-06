# Portfolio site — SB Karthik (08Bekfast.github.io)

Personal portfolio served by GitHub Pages from the `main` branch of this repo
at https://08bekfast.github.io. This file is the project's memory: every new
Claude session on this repo reads it first. Keep the "Open items" and
"Decisions log" sections up to date when things change.

## Who it's for
- Owner: SB Karthik — ECE undergrad at RV College of Engineering, Bengaluru
  (2024–2028), embedded systems / PCB design, Formula Student EV battery
  electronics, event photographer, high-altitude trekker.
- Audience: recruiters, professors, club/team leads. Many will give it ~10
  seconds on a phone. Who he is + best work must be clear on the first screen.

## Non-negotiables
- **Quick to use.** Unique enough to grab attention, never so clever that an
  impatient visitor gets annoyed. No "press any key to start" gates, no fake
  desktop to navigate, no scroll-jacking. Normal scrolling and tapping.
- **Not generic.** Must not look like a template or typical AI-made site.
- **Phone first.** Test at 390px wide and at 1440px wide. Anything that relies
  on hover needs a touch equivalent (e.g. play/reveal when scrolled into view).
- **Fast.** Plain HTML/CSS/JS, no framework, no build step required. Target
  under ~1s first paint on mobile data. Lazy-load images.
- **Accessible.** Real text (not images of text), keyboard navigable, respects
  `prefers-reduced-motion` (turn off flashes/animations), good contrast.
- **Never publish** his phone number. Email and LinkedIn: only once he
  provides them (see Open items).

## Design direction: "Summit System"
Retro Apple-ish (classic Mac OS, ~System 6/7 era: platinum grey windows,
1-bit dithering, pixel UI font, title bars with stripes) crossed with a
high-altitude climb. Inspiration only: **do not use** Apple's logo, Apple's
original fonts (Chicago, Geneva) or the Mac startup chime. Use free/open
look-alike fonts, self-hosted (e.g. from npm `@fontsource/*` packages; Google
Fonts may be blocked by the cloud environment's network) with licences that
allow web use. Make our own small sound effects (Web Audio), off by default
or very subtle, with a mute toggle.

Elements:
1. **Menu bar** fixed at top in classic-Mac style; it IS the navigation:
   Projects · Photos · Treks · Contact. Right side shows a live altitude
   readout (e.g. `▲ 4,200 m`) that climbs as you scroll.
2. **The page is a climb.** Sections are camps: Base Camp (intro) → Camp I
   (projects) → Camp II (experience/roles) → Summit (contact). A thin
   elevation profile down the side shows scroll position.
3. **Hero: an "About This Mac"-style window about Karthik.** Spec-sheet
   jokes that are also real info, e.g. Processor: ECE @ RVCE · Memory: 9.16
   GPA · Startup disk: Formula Student EV · Peripherals: camera, trekking
   poles. Bio paragraph left as a placeholder (owner will write it).
4. **Projects as classic-Mac windows.** Each image starts as a 1-bit dithered
   version and resolves to full colour as it enters the viewport (pre-generate
   the dithered versions or do it in a canvas; must stay fast). Short
   case-study view per project: problem → what I built → hardest part →
   result, plus links.
5. **Photos button = camera shutter.** Click → shutter sound + white flash
   (skipped under reduced motion) → photo gallery opens on the site
   (lightbox, swipe on phone). Photos come from **Flickr** (owner has ~40);
   they are embedded, not stored in this repo. Until the Flickr album is
   provided, build the gallery against a small `photos.json`/config with
   placeholder entries so wiring Flickr in later is a one-line change.
6. **Trek log.** Card per trek: name, max altitude, year, photo; contour-line
   (topographic) styling. Placeholder data until he sends the list.
7. **One or two small easter eggs** for curious visitors, never in the way.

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
- After a meaningful change: check with Playwright screenshots at 390px and
  1440px, then commit and push to `main` (GitHub Pages deploys it). Also fine
  to publish a private preview with the artifacts tool so he can look on his
  phone.
- Optimise images before committing (resize to ≤1600px wide, WebP/JPEG).

## Open items (owner to provide)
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
