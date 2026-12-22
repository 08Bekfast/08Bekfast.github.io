# Handoff: v4 "Sit down and log in" (classic Mac desktop, upgraded)

Written 2026-12-22 for the next Claude session. Read CLAUDE.md first, then this.
The owner wants to **keep the classic Mac OS desktop (v3)** and build on it, and
add a short motion intro: someone sits down at a computer and the camera goes
into the screen. Work through the phases in order; ship each phase on its own
(build passes, screenshots at 390px and 1440px, commit, push to `main`).

## Current state (v3, live)
- Next.js 16 static export, Tailwind v4, deployed by `.github/workflows/deploy.yml`.
  `npm ci && npm run build` passes. Source in `src/`.
- Desktop: menu bar, draggable windows, Finder ("Projects"), ReadMe.txt,
  ISP_Pipeline.app, Photos.app, Terminal.app, Resume.pdf, Control_Panel.app,
  Snake.app. Phones (<768px) get Plain View, a scrolling page.
- **Credibility problems on the live site (fix in Phase 0):**
  - All four projects in `src/data/projects.ts` are invented placeholders
    (Camera ISP, 16S BQ76952 BMS, SAME51 Ethernet driver, STM32 CAN node) with
    made-up specs and "debug stories". Their repo links
    (`08Bekfast/camera-isp`, `bms`, `same51-gmac`, `stm32-can-node`) do not
    exist publicly (checked 2026-12-22 with `git ls-remote`).
  - ISP_Pipeline.app, the "flagship", demonstrates a project the owner has
    not done.
  - `src/data/photos.json` gives procedurally generated images real trek
    names, dates, altitudes and EXIF (Kedarkantha, Hampta, Rupin, Brahmatal,
    Kang Yatse). Unknown whether he did these treks.
  - `src/lib/site.ts`: email `you@example.com` and a placeholder LinkedIn URL are
    live links. `public/resume.pdf` is a stand-in.
  - The role line mentions "Digital RTL" and the toolchain lists Verilator,
    which only the invented ISP project supports.
- Sound and CRT default to ON (`src/lib/store.tsx`, prefs key `macos.prefs.v2`).

## Phase 0: make it true (before any new features)
1. Replace `projects.ts` with the four real projects from CLAUDE.md → Content
   (NTC Expansion Board, CAN Thermal-Control Nodes, Eddy Current Separator,
   RPS_5V). Keep the type but change fields to fit: problem, what I built,
   hardest part (placeholder "to add" until the owner writes it), result,
   links. Only real repo links (Eddy-Current-Separator, RPS_5V).
2. Media: copy and compress from the public repos (the v1 commit `c469766`
   already has `assets/img/ecs/*.webp` and `assets/img/rps/schematic.webp`
   that can be reused via `git show c469766:<path>`).
3. Ask the owner whether ISP_Pipeline.app stays as a clearly labelled toy
   ("photo toy, not a project") or goes. Do not keep it as the flagship.
4. Photos: either real photos, or neutral placeholders with no place names,
   dates or EXIF. Ask him which treks he has actually done.
5. Remove the live placeholder email/LinkedIn links (hide until provided).
   Hide Resume.pdf until a real one (without his phone number) exists.
6. Sound default OFF (CLAUDE.md non-negotiable); bump the prefs key so old
   visitors reset. CRT: keep, but lighter on Plain View / small screens.

## Phase 1: the intro, "sit down and log in" (the new thing)
Reference: portfolios where the camera flies into a CRT on a desk (Henry
Heffernan's is the best known). Ours stays 2.5D and light.
- Sequence, ≤ 3.5 s total:
  1. Dark room, desk, a beige compact computer of our own design (no Apple
     logo, no Apple chime), a person (silhouette, from behind) pulls the chair
     in and sits.
  2. Power-on: click sound (if sound enabled), CRT warm-up glow, our own
     "happy computer" icon and the name "SB Karthik".
  3. Camera dollies into the screen; the bezel scales past the viewport edges
     and the live desktop is already underneath.
- Build: layered SVG/CSS (or Lottie-free JS) with transform/opacity only;
  no Three.js. Preload nothing heavy; the desktop renders behind it.
- Rules (CLAUDE.md "no gates"): any click, key or tap skips instantly; a
  visible "Skip" button; plays once per visitor (localStorage), never on
  `prefers-reduced-motion`, never on Plain View/phones (phones get a 1 s
  power-on flash at most), never on deep links (`/#project-...`).
- Also add the reverse as an easter egg: Special › Shut Down → CRT collapses
  to a line and a dot, "It's now safe to close this tab." Click to restart.

## Phase 2: desktop first screen (the 10-second test)
- Replace the Finder + ReadMe opening with one centred
  **"About This Karthik"** window (like About This Mac): one-line who he is,
  best project thumbnail, buttons "Open Projects" and "Photos". The spec-sheet
  jokes from v1 fit here (Processor: ECE @ RVCE · Startup disk: Formula
  Student EV · Peripherals: camera, trekking poles). No GPA, no coursework:
  the owner does not want a résumé on the site.
- Real projects as their own desktop icons (custom 32 px 1-bit icons: board,
  CAN bus, separator, power supply) so the best work is visible without
  opening a folder.
- Wallpaper: one of his real photos once available.
- Trash can icon bottom-right (easter egg: "Empty Trash" deletes the CRT
  scanlines; Put Back restores).

## Phase 3: a small working app per real project (replaces the ISP idea)
Same spirit as ISP_Pipeline, but each one is about work he actually did and
uses real numbers:
- **Thermistor.app** (NTC board): drag a cell temperature; shows NTC
  resistance (Beta equation, state the Beta used), the 13-channel mux scan
  stepping, and the value the ADBMS would read. Toggle v1 (analog mux) vs v2
  (STM32F446 over CAN).
- **CAN_Monitor.app** (CAN nodes): three nodes, a live frame log (ID, DLC,
  data), a setpoint knob; the fan node switches on above threshold.
- **Separator.app** (eddy current separator): pick Al / Cu / brass, launch a
  piece, it lands within the measured throw range (Al 1.25–1.70 m, Cu
  1.00–1.60 m, brass 0.90–1.50 m).
- **Scope.app** (RPS_5V): AC in → rectified → CLC filtered → regulated 5 V,
  one stage per channel.

## Phase 4: the rest of the desktop
- Project windows: problem → what I built → hardest part → result, photos
  with the 1-bit-dither-to-colour reveal from v1, links.
- Photos.app: real photos (repo or Flickr), slideshow, shutter sound + flash
  (skipped under reduced motion), "Set as wallpaper" (exists).
- **Treks**: new "Trek_Log" window/HyperCard-style stack: one card per trek
  with contour drawing, max altitude, year, photo; plus a menu-bar extra
  showing altitude (from v1). Data in `src/data/treks.json`, placeholders until
  the owner sends the list.
- Terminal: add `projects`, `cat <project>`, `treks`, `whoami`.
- Window open/close zoom rects exist; add the classic window-shade collapse.

## Phase 5: phones (Plain View)
- Keep it a normal scrolling page, but dress it in the same chrome (window
  title bars as section headers, Platinum palette) so phone and desktop feel
  like one site. First screen: name, one line, best project.
- Do not lead with an app demo on phones.

## Owner inputs still needed
Real project photos (NTC board, CAN rig), the "hardest part" for each project,
which treks he has done (name, max altitude, year, photo), public email,
LinkedIn, résumé PDF without phone number, decision on ISP_Pipeline.app.
