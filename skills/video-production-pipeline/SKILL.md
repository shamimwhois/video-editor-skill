---
name: video-production-pipeline
description: "Master 7-stage end-to-end AI video production and editing orchestrator: creative brief, timed beat sheet, Playwright live capture, HyperFrames + GSAP programmable motion graphics, broadcast audio mastering, dual-format 16:9 + 9:16 Reels export, and frame-accurate visual QC."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: video-production
---

# Video Production Pipeline (Master 7-Stage Director Workflow)

Use this skill as the entry point for any non-trivial video project — product launch films, software walkthroughs, before-vs-after proof demos, online course lessons, promotional Reels/Shorts, or marketing explainers.

## Toolchain Decision Matrix

Pick the right rendering stack before writing a single line of code:

| Project Need | Recommended Primary Stack | Companion Tools |
| :--- | :--- | :--- |
| Product promo film, code walkthrough, kinetic typography, SaaS demo with lower-thirds & camera zooms | **HyperFrames + GSAP (`window.__timelines`)** | Playwright live capture + FFmpeg audio mastering |
| Online course module with slides, slow code diffs, terminal proofs & chapter markers | **HyperFrames + GSAP** + Playwright capture | FFmpeg chapter muxer + SRT/VTT captions |
| Raw footage trim, concat, speed ramp, PiP, subtitle burn-in, batch social re-encode | **FFmpeg `filter_complex`** | `ffprobe` + contact-sheet QC |
| Dual-format release (`1920x1080` master + `1080x1920` vertical Reel) | **Two native HyperFrames compositions** (`film/` + `film-reel/`) | Native desktop + native mobile Playwright recordings |

## The 7-Stage Production Lifecycle

### Stage 1 — Creative Brief & Deliverable Lock
Before recording or animating, define and record in `storyboard.json`:
1. **Goal & Audience**: Launch promo, developer technical proof, course lesson, or social hook.
2. **Deliverables**: Exact formats (e.g., `1920x1080 @ 30fps` YouTube/Web master + `1080x1920 @ 30fps` Reels/Shorts/TikTok vertical + `1280x720` thumbnail).
3. **Runtime Budget**:
   - Social Reel / Short: `45–85 s` (hook in first `2.0 s`, core proof by `12 s`).
   - SaaS Launch Promo: `90–220 s` (4-Act structure: Hook → Problem/Plain State → Live Proof & Diffs → Platform Tour & CTA).
   - Course Lesson: `4–12 min` (micro-chapters of `60–150 s` each; never exceed 15 min per lesson).
4. **Audio Plan**: Voiceover + ducked BGM (`-16 LUFS`), OR Instrumental BGM + peak-aligned SFX (`-16 LUFS` widescreen / `-14 LUFS` Reel).

### Stage 2 — Timed Beat Sheet & Narrative Architecture
Map every second before generating assets. A proven 4-Act Technical Film structure:

| Act | Beat | Target Share | Purpose |
| :--- | :--- | :--- | :--- |
| **Act 0** | Cold Open Hook | `0–4.5 s` | Visual impact + crisp 1-line value proposition; zero slow logos |
| **Act 1** | Plain Original Baseline | `15–20%` | Show readable real source code AND live original running app/CLI |
| **Act 2** | Live Transformation + Slow Diff + After Proof | `50–55%` | Live UI capture (`1.0x–1.1x`), slow `115–140 px/s` split diff, live after-state parity proof |
| **Act 3** | Platform / Ecosystem Tour | `15–20%` | Subtle Ken Burns drift (`1.0 -> 1.05`) over pricing, admin, workspace, themes |
| **Act 4** | Hero CTA End Card | `5–8 s` | Riser (`-1.3 s`) → Impact (`0.0 s`) → crisp brand lockup + CTA URL |

### Stage 3 — Zero-Leak Asset & Screen Capture
Delegate to **`playwright-screen-capture`** for real browser/app footage:
- Record desktop flows at `1920x1080` with injected visible studio cursor + click ripples.
- Record mobile flows natively at `390x844` or `430x932` (`deviceScaleFactor: 2`) with a `32px` touch dot — **never** crop a `16:9` desktop recording into `9:16`.
- Normalize every raw `.webm` capture into constant-frame-rate (`CFR 30fps`, `yuv420p`) MP4 assets immediately after capture.
- Execute real before/after commands and persist verified outputs into `runtime-proofs.json` (hashes, latencies, stdout lines) so graphic cards reflect 100% genuine data.

### Stage 4 — Programmable Motion Composition
Delegate to **`motion-graphics-and-code-review`**:
- Build clean, modular sub-compositions under `compositions/` referenced by `data-composition-src`.
- Wrap all `<video>` clips inside `.cam-wrap` divs and animate camera punch-in zoom/pan on `.cam-wrap` only.
- Enforce `115–140 px/s` reading velocity on all code reviews and split diffs using the pacing calculator:
  ```bash
  node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125
  ```
- Register every timeline paused on `window.__timelines[id]` with deterministic GSAP tweens only.

### Stage 5 — Sound Design & Broadcast Mastering
Delegate to **`audio-sound-design-and-mastering`**:
- Separate audio strictly by lane: Lane 1 Voiceover, Lane 2 BGM bed, Lane 3 Primary peak-aligned SFX (`whoosh`, `ui-click`, `ui-pop`, `riser`), Lane 4 Climax accents (`impact`).
- Align every SFX peak to the exact cut boundary (`sfx_start = cut_time - peak_offset`).
- Master final stereo 48 kHz mix with two-pass EBU R128 `loudnorm` and log all tracks in `AUDIO-CREDITS.md`.

### Stage 6 — Multi-Format Render & Packaging
Delegate to **`multi-format-reels-and-ffmpeg`**:
- Render both `1920x1080` widescreen and `1080x1920` mobile Reel using dedicated native layouts that respect social platform safe zones.
- Export `H.264 High@4.1`, `yuv420p`, `AAC-LC 192k 48kHz`, `-movflags +faststart`.
- Mux YouTube/LMS chapter metadata and generate `.srt`/`.vtt` captions where applicable.

### Stage 7 — Mandatory Frame-Accurate Visual & Audio QC Gate
Delegate to **`video-qc-and-delivery`**:
- Run `npx hyperframes check` (zero errors).
- Run `node bin/video-editor-skill.mjs qc <final.mp4> --out-dir qc/` to verify `ffprobe` specs, EBU R128 loudness, black/freeze frames, and render a `4x3` visual contact sheet.
- Visually inspect the contact sheet and critical timestamp frames before handing off to the user.

## Anti-Patterns to Reject Immediately
- Scrolling code faster than `160 px/s` (viewers cannot read a single line).
- Cropping a `16:9` screen capture to fake a `9:16` Reel.
- Skipping before-vs-after execution proof in technical software demos.
- Shipping an MP4 without inspecting rendered frames and checking `-16/-14 LUFS` loudness.
- Putting uncredited copyrighted music or hardcoded `.env` credentials into footage.
