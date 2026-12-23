# Complete Video Production, Course Editing & Multi-Format Studio Architecture

This architectural reference documents the end-to-end engineering pipeline behind **Video Editor Skill (`v1.0.0`)** — unifying **Playwright live screen capture**, **HyperFrames + GSAP programmable motion graphics**, **broadcast EBU R128 sound design**, **dual-format `16:9` + `9:16` mastering**, **online course curriculum production**, and **frame-accurate automated visual QC**.

---

## 1. End-to-End 7-Stage Production Pipeline

```mermaid
flowchart LR
    S1["1. Brief & Beat Sheet<br/>(storyboard.json)"] --> S2["2. Live Capture<br/>(Playwright 16:9 & 9:16)"]
    S2 --> S3["3. CFR Normalize<br/>(FFmpeg 30fps yuv420p)"]
    S3 --> S4["4. Motion & Diffs<br/>(HyperFrames + GSAP)"]
    S4 --> S5["5. Audio Mastering<br/>(4-Lane SFX + EBU R128)"]
    S5 --> S6["6. Dual Render<br/>(1080p + 1080x1920 Reel)"]
    S6 --> S7["7. QC Gate<br/>(ffprobe + 4x3 Sheet)"]
    S7 -->|Defects Found| S4
    S7 -->|PASS| OUT["Delivery Bundle<br/>(MP4 + SRT + Chapters)"]
```

---

## 2. Deterministic Code Readability & Pacing Mathematics

Speed is the #1 failure mode of developer promo films and online course lessons. Every scrollable code window MUST be derived mathematically rather than eyeballed:

- Let $N$ be curated visible source lines (recommended `45–75` lines for `1080p`, `18–26` wrapped lines per stacked pane for `1080x1920` Reels).
- Let $h$ be CSS `line-height` in pixels (`27–32 px`) and $V$ be the clipped code viewport height in pixels.
- Let $v$ be the target reading velocity in pixels/second (**optimal band: `115–140 px/s`**, roughly `4.0–4.8 lines/s`).

$$\Delta y = \max(0,\; N \cdot h - V), \qquad T_{\text{scroll}} = \frac{\Delta y}{v}, \qquad T_{\text{total}} = T_{\text{hold,start}} + T_{\text{scroll}} + T_{\text{spotlight}} + T_{\text{hold,end}}$$

The bundled CLI calculates exact GSAP tween coordinates directly:

```bash
node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125 --hold-start 2.2 --hold-end 2.0
```

---

## 3. Zero-Overlap 4-Lane Audio & Sonic-Peak Alignment

```mermaid
sequenceDiagram
    participant V as Visual Cut (t = C)
    participant L1 as Lane 1 (Voiceover)
    participant L2 as Lane 2 (BGM Bed)
    participant L3 as Lane 3 (Primary SFX)
    participant L4 as Lane 4 (Impact Accents)

    L1->>L2: Sidechain duck (-14 dB under speech)
    Note over L3: sfx_start = C - peak_offset
    L3->>V: Whoosh / Riser reaches peak exactly at t = C
    V->>L4: Climax Impact transient hits cleanly at t = C
    Note over L3,L4: Zero overlapping clips on the same lane
```

### Target Broadcast Loudness Matrix

| Deliverable Type | Integrated (`I`) | True Peak (`TP`) | Loudness Range (`LRA`) | Sample Rate |
| :--- | :---: | :---: | :---: | :---: |
| YouTube / Course Lessons / SaaS Promo Films | `-16.0 LUFS` | `-1.5 dBTP` | `11 LU` | `48 kHz` Stereo |
| Instagram Reels / TikTok / YouTube Shorts | `-14.0 LUFS` | `-1.0 dBTP` | `9 LU` | `48 kHz` Stereo |

---

## 4. Dual-Format Safe-Zone & Viewport Architecture

| Canvas | Resolution | Capture Method | Safe-Zone Clearance | Code Diff Layout |
| :--- | :---: | :--- | :--- | :--- |
| **Desktop Master** (`16:9`) | `1920 x 1080` | Playwright `1920x1080` + `26px` studio cursor | `top >= 64px`, `bottom >= 88px`, `sides >= 80px` | Left (`BEFORE`) vs Right (`AFTER`) side-by-side |
| **Vertical Reel** (`9:16`) | `1080 x 1920` | Native Playwright `390x844 @ 2x` + `32px` touch dot | `top >= 150px`, `bottom >= 300px`, `right >= 120px`, `left >= 48px` | Top (`BEFORE`) over Bottom (`AFTER`) stacked |
| **Social Square** (`1:1`) | `1080 x 1080` | Dedicated square composition | `>= 64px` on all edges | Focused single card or compact split |

---

## 5. Mandatory Pre-Delivery QC Gate

Every final render MUST pass the 4-layer QC check (`node bin/video-editor-skill.mjs qc <file.mp4>`):

1. **Stream Compatibility**: `H.264 High@4.1`, `pix_fmt = yuv420p`, CFR (`r_frame_rate == avg_frame_rate`), `AAC 48 kHz`, `-movflags +faststart`, A/V drift `<= 0.35 s`.
2. **Loudness Compliance**: Two-pass EBU R128 verification (`TP <= -0.8 dBTP`, Integrated loudness within `+/- 3 LU` of target).
3. **Anomaly Detection**: Zero unintended black frames (`blackdetect`) or prolonged dead air (`silencedetect`).
4. **Human/Agent Visual Inspection**: Read the auto-generated `4x3` contact sheet (`qc/contact-sheet.jpg`) and confirm crisp typography, intact Bengali/Arabic/UTF-8 shaping, safe-zone clearance, and zero leaked secrets.
