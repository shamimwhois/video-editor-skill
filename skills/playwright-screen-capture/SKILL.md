---
name: playwright-screen-capture
description: "Studio-grade live browser and web app screen recording using Playwright Chromium: 16:9 desktop and native 9:16 mobile viewports, injected studio cursor and touch click ripples, smooth pointer choreography, real before-vs-after execution proof harnesses, and CFR FFmpeg normalization."
license: MIT
metadata:
  author: shamimwhois
  version: "1.0.0"
  category: capture
---

# Playwright Live Screen Capture & Runtime Proof Recording

Use this skill to capture crisp, repeatable, zero-glitch live recordings of web apps, dashboards, SaaS workflows, and live before-vs-after demos at both Desktop (`1920x1080`) and Mobile Reel (`390x844` / `430x932`) viewports.

## 1. Golden Capture Rules

1. **Record Desktop & Mobile Natively**:
   - Desktop Master (`16:9`): `viewport: { width: 1920, height: 1080 }`, `recordVideo: { dir, size: { width: 1920, height: 1080 } }`.
   - Mobile Reel (`9:16`): `viewport: { width: 390, height: 844 }` (or `430x932`), `deviceScaleFactor: 2`, `hasTouch: true`, `isMobile: true`, `recordVideo: { dir, size: { width: 780, height: 1688 } }` (or `1080x1920` via `540x960 @ 2x`).
2. **Never Leak Real Credentials or PII**:
   - Load test credentials strictly in memory from local environment variables or dedicated demo seed accounts.
   - Never open `.env`, password managers, personal email inboxes, or OS desktop notifications on camera.
   - Mask API keys or tokens in recorded UIs unless they are disposable synthetic demo keys.
3. **Normalize VFR WebM → CFR MP4 Immediately**:
   - Playwright saves variable-frame-rate VP8 `.webm` files that drift when seeked in HyperFrames or NLEs.
   - Convert every recorded `.webm` right after `context.close()` to Constant Frame Rate (`30fps` or `60fps`, `yuv420p`, `-g 30` keyframe interval for instant frame seeking!).

## 2. Studio Cursor & Click Ripple Injection (Desktop 16:9)

Headless Chromium hides the native OS mouse pointer. Inject a crisp studio pointer + expanding click ripple via `context.addInitScript(...)` so viewers always follow every action:

```javascript
export const DESKTOP_CURSOR_INIT = () => {
  window.__installStudioCursor = () => {
    if (document.getElementById('ves-studio-cursor')) return;
    const style = document.createElement('style');
    style.textContent = `
      #ves-studio-cursor {
        position: fixed; left: -100px; top: -100px; width: 26px; height: 26px;
        border-radius: 9999px; border: 2.5px solid #ffffff;
        background: rgba(244, 63, 94, 0.88);
        box-shadow: 0 0 0 5px rgba(244, 63, 94, 0.25), 0 8px 22px rgba(0,0,0,0.45);
        pointer-events: none; z-index: 2147483647;
        transform: translate(-50%, -50%);
        transition: left 0.32s cubic-bezier(0.22, 1, 0.36, 1),
                    top 0.32s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.12s ease;
      }
      #ves-studio-cursor.pressed { transform: translate(-50%, -50%) scale(0.78); }
      .ves-ripple {
        position: fixed; width: 18px; height: 18px; border-radius: 9999px;
        border: 3px solid #38bdf8; pointer-events: none; z-index: 2147483646;
        transform: translate(-50%, -50%) scale(0.5); opacity: 0.95;
        animation: vesRipple 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes vesRipple {
        to { transform: translate(-50%, -50%) scale(3.2); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    const el = document.createElement('div');
    el.id = 'ves-studio-cursor';
    document.body.appendChild(el);
  };
  window.__moveStudioCursor = (x, y) => {
    window.__installStudioCursor();
    const el = document.getElementById('ves-studio-cursor');
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  };
  window.__pulseStudioClick = (x, y) => {
    window.__moveStudioCursor(x, y);
    const el = document.getElementById('ves-studio-cursor');
    el.classList.add('pressed');
    const r = document.createElement('div');
    r.className = 'ves-ripple';
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    document.body.appendChild(r);
    setTimeout(() => { el.classList.remove('pressed'); }, 140);
    setTimeout(() => { r.remove(); }, 600);
  };
  document.addEventListener('DOMContentLoaded', () => window.__installStudioCursor());
};
```

For **Mobile Reels (`9:16`)**, replace the cursor with a `32px` translucent touch indicator (`#10b981` emerald or `#38bdf8` sky glow) so taps feel authentically mobile!

## 3. Smooth Interaction Choreography Helper

Never teleport clicks instantaneously — glide to the element's bounding-box center, hold `220ms`, pulse ripple, click, then hold for UI settle:

```javascript
export async function studioClick(page, locator, { pauseAfterMs = 650 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error('Target element has no bounding box');
  const cx = Math.round(box.x + box.width / 2);
  const cy = Math.round(box.y + box.height / 2);
  await page.evaluate(([x, y]) => window.__moveStudioCursor?.(x, y), [cx, cy]);
  await page.waitForTimeout(360);
  await page.evaluate(([x, y]) => window.__pulseStudioClick?.(x, y), [cx, cy]);
  await locator.click();
  await page.waitForTimeout(pauseAfterMs);
}

export async function smoothScroll(page, deltaY, steps = 20, stepMs = 45) {
  const perStep = deltaY / steps;
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, perStep);
    await page.waitForTimeout(stepMs);
  }
}
```

## 4. CFR Transcode & Frame-Seeking Normalization

Convert every Playwright `.webm` immediately to seek-friendly H.264 CFR MP4 (keyframe every 1s via `-g 30` so HyperFrames / FFmpeg frame-seeking is instant and exact):

```bash
ffmpeg -y -i raw-capture.webm \
  -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#060911" \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -g 30 -keyint_min 30 -sc_threshold 0 \
  -an -movflags +faststart scene-clean.mp4
```

Key flags explained:
- `-g 30 -keyint_min 30 -sc_threshold 0`: deterministic 1-second GOPs for zero seek stutter in HyperFrames.
- `-an`: strips silent/garbage WebM audio track so music and SFX lanes stay 100% clean.
- `-crf 17`: near-lossless crisp UI typography and syntax-highlighted text.

## 5. Live Before-vs-After Proof Capture Protocol

When recording technical transformations (e.g., code compilation, encryption, performance optimization, UI redesign):
1. Run and record the **original** artifact live (`before-live.mp4`) and capture exact stdout/metrics/SHA-256 into `runtime-proofs.json`.
2. Record the **live transformation** inside the application (`transform-live.mp4`) at natural `1.0x–1.1x` playback speed (never `3x` unreadable fast-forward).
3. Run and record the **transformed** artifact live (`after-live.mp4`) and assert parity against `before` metrics in `runtime-proofs.json`.
4. Feed `runtime-proofs.json` directly into your motion-graphics verdict cards so every number on screen is verifiable truth.
