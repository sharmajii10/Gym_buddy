# Spotter

A minimalist workout tracker. Log your lifts, keep showing up.

Spotter plans your week by muscle group and exercise, logs every set in a few taps, and always shows what you did last time so you know what to beat. No accounts, no backend of its own — it's a static site that happens to talk to a small Supabase project for optional cross-device sync.

**Live app:** https://sharmajii10.github.io/Gym_buddy/

## Features

- **Weekly schedule** — assign workout groups to days, and pick exactly which exercises apply on each day (a Back day on Monday can be a different set of exercises than a Back day on Thursday).
- **Set-by-set logging** — logging a set shows Set 1, Set 2, Set 3... as you go, with the form clearing after each one.
- **Last-time reference** — every exercise shows your last prior-day session, so you always know what to beat.
- **Personal records** — a new heaviest weight (or longest hold, for timed exercises) triggers a confetti moment.
- **Per-exercise history** — full chronological log of every session for any exercise, with a one-tap way to clear it.
- **Glimpse strip + Complete Workout** — a quick-glance row of today's exercises, and a way to mark the day done once you've logged at least one set.
- **Cross-device sync** — an optional sync code (no account) to carry your history to a new phone, with last-write-wins reconciliation between devices.
- **Installable PWA** — add it to your home screen on iOS or Android; works offline since everything is cached locally.
- **Dark mode** — follows your system theme automatically.

## Tech

Plain HTML/CSS/vanilla JS (ES modules), no build step and no framework — the repo itself is the deployed static site via GitHub Pages. Data lives in the browser's `localStorage`. Sync, where enabled, talks directly to a Supabase project's REST API from the client (see `js/supabaseConfig.js`).

## Running it locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Design

Built against the Spotter brand kit and design system: Manrope + DM Sans typography, a charcoal-and-amber palette with a lavender accent, and a token-based component system (Button, SetRow, Field, BottomNav, and more) that's dark-mode first-class throughout.
