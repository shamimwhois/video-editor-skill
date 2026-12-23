---
name: motion-graphics-and-code-review
description: "Programmable HyperFrames + GSAP motion graphics and ultra-readable code walkthrough engineering: deterministic seekable timelines, .cam-wrap zoom/pan choreography, 115-140 px/s slow code scrolling, side-by-side 16:9 and stacked 9:16 before-vs-after split diffs, spotlight callouts, and broadcast lower-thirds."
license: MIT
metadata:
  author: shamimwhois
  version: "1.0.0"
  category: motion-graphics
---

# Motion Graphics, Camera Choreography & Slow Code Reviews

Use this skill to author crisp, broadcast-quality motion graphics, intro/outro title cards, lower-thirds, kinetic proof cards, and slow readable code reviews using HyperFrames + GSAP.

## 1. Deterministic Seekable Timeline Contract

HyperFrames renders frames by seeking `window.__timelines[id]` to arbitrary timestamps `t`. Violating determinism causes flickering, frozen animations, or visual drift:

```html
<script>
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });

  // Always add non-paused child timelines or direct tweens to `tl`
  tl.from('#headline', { y: 28, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0.15);
  tl.from('#subcopy',  { y: 18, opacity: 0, duration: 0.45, ease: 'power2.out' }, 0.42);

  // Delayed Ken Burns / camera drifts MUST pass immediateRender: false
  tl.fromTo(
    '#cam-tour',
    { scale: 1.0 },
    { scale: 1.05, y: -12, duration: 8.5, ease: 'none', immediateRender: false },
    12.0
  );

  window.__timelines['scene-id'] = tl;
</script>
```

**Strict Invariants**:
- NEVER call `Math.random()`, `Date.now()`, `performance.now()`, `setTimeout`, `setInterval`, or `requestAnimationFrame` inside compositions.
- NEVER add a `{ paused: true }` child timeline to a root timeline (paused children do not advance on parent seek).
- ALWAYS assign `class="clip"`, `data-start`, and `data-duration` to timed scene elements.
- ALWAYS escape `/*` and `*/` inside inline HTML/template literals when embedding source code (`&#47;*`, `*&#47;`) so code snippets never break script/style parsers.

## 2. The `.cam-wrap` Camera Punch-In Pattern

Never animate `scale`, `x`, or `y` directly on a `<video>` element! Wrap every live screen recording inside `.cam-wrap` and animate the wrapper:

```html
<style>
  .cam-wrap {
    position: absolute; inset: 0; overflow: hidden;
    transform-origin: center center; pointer-events: none;
  }
  .stage-video {
    position: absolute; left: 0; top: 0;
    width: 1920px; height: 1080px; object-fit: contain; background: #060911;
  }
</style>

<div id="cam-demo" class="cam-wrap" style="z-index: 6">
  <video id="clip-demo" class="clip stage-video" src="assets/demo.mp4"
         muted playsinline data-start="12" data-duration="10"
         data-playback-rate="1.0" data-track-index="0"></video>
</div>
```

```javascript
// Smooth 0.75s punch-in onto focal UI panel, hold for inspection, then return cleanly
mainTl.to('#cam-demo', { scale: 1.18, x: -120, y: -42, duration: 0.75, ease: 'power2.inOut' }, 13.8);
mainTl.to('#cam-demo', { scale: 1.0,  x: 0,    y: 0,   duration: 0.65, ease: 'power2.inOut' }, 20.5);
```

## 3. Slow, Ultra-Readable Code Walkthroughs (`115–140 px/s`)

Viewers abandon videos where code whizzes past too fast to read. Enforce the **3-Phase Readability Cadence**:

1. **Curate the Window**: Slice the high-signal `45–75` core lines (never dump 400 lines of boilerplate).
2. **Typography**:
   - `1920x1080` single-pane code review: `18px` font / `29px` line-height.
   - `1920x1080` side-by-side split diff: `16.5px` font / `27px` line-height.
   - `1080x1920` vertical Reel stacked diff: `19px` font / `28px` line-height (top/bottom panes, 18–26 wrapped lines per pane).
3. **Exact Linear Scroll Math**:
   ```javascript
   const scrollY = -Math.max(0, lines.length * lineHeightPx - viewportHeightPx);
   // Phase 1: Opening hold (1.6s - 3.8s)
   // Phase 2: Linear glide (ease: 'none') at 115 - 135 px/s
   const scrollDur = Math.max(6.0, Math.abs(scrollY) / 125);
   tl.to('#code-track', { y: scrollY, duration: scrollDur, ease: 'none' }, openingHoldSec);
   // Phase 3: Final reading hold (1.5s - 2.2s) before transition out
   ```
4. **Mid-Scroll Spotlight Callouts**:
   - Highlight key security/logic tokens (e.g., encrypted literals, SQL queries, algorithm core) with a floating high-contrast callout pill held for `3.5–4.5 s` while subtly glowing the target region.

## 4. Before-vs-After Split Diff Layouts

- **Widescreen (`1920x1080`)**: Side-by-side two-column studio frame (`50% / 50%` with `24px` gutter):
  - Left Pane (`BEFORE` — emerald/sky or neutral slate header badge, clean syntax highlighting).
  - Right Pane (`AFTER` — rose/amber/violet accent badge, distinct highlight tokens on transformed lines).
  - Synchronize both tracks on the exact same `scrollStart` and `scrollDur` so viewers compare line-for-line effortlessly!
- **Vertical Mobile Reel (`1080x1920`)**: Stacked two-row frame inside safe zones (`top: 165px`, `bottom: 310px`):
  - Top Pane (`BEFORE` — `~600px` height) + concise divider badge (`→ TRANSFORMED`) + Bottom Pane (`AFTER` — `~600px` height) + compact Proof Verdict footer pill.

## 5. Broadcast Overlays & Lower-Thirds

Place a dedicated `pro-overlays.html` sub-composition on `data-track-index="1"` (`z-index: 30`) spanning all live footage segments:
- **Beat Lower-Third**: Glassmorphic pill (`rgba(6, 9, 17, 0.86)`, `1px solid` accent border, 2-line max: small uppercase act label + bold 5-word headline) sliding in `0.35 s` after cut and holding `3.5–4.5 s`.
- **Subtle Scene Dip-to-Dark Wipe**: Quick `0.18 s` dip opacity flash (`0 -> 0.55 -> 0`) synced to `whoosh` peak on hard live-footage cuts.
- **Progress Micro-Bar**: Optional `3px` top/bottom timeline progress line so viewers sense momentum throughout long walkthroughs or course lessons.
