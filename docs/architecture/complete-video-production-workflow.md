# Complete Video Production, Screen/Audio Recording, VFX, Course & MCP Studio Architecture (v2.0.0)

This architectural reference documents the complete end-to-end engineering pipeline behind **Video Editor Skill (`v2.0.0`)** and its zero-dependency **`video-editor-mcp`** server — covering **native desktop/webcam/terminal & Playwright capture**, **30+ transitions & VFX**, **Rec.709 color grading**, **microphone vocal recording & DSP effects**, **local SFX synthesis & BGM beat-syncing**, **kinetic captions**, **AI jump-cut/podcast editing**, **dual-format `16:9` + `9:16` Reels**, and **automated broadcast visual QC**.

---

## 1. End-to-End Studio Pipeline & MCP Architecture

```mermaid
flowchart LR
    S1["1. Brief & Beat-Grid<br/>(storyboard + BPM)"] --> S2["2. Multi-Source Capture<br/>(Desktop/Webcam/Terminal/Browser)"]
    S2 --> S3["3. Vocal DSP & Local SFX<br/>(Denoise/EQ/Comp + lavfi)"]
    S3 --> S4["4. Motion, Transitions & VFX<br/>(HyperFrames/GSAP + xfade/LUT)"]
    S4 --> S5["5. BGM Ducking & Captions<br/>(Midrange Carve + HarfBuzz ASS)"]
    S5 --> S6["6. Dual Render & NLE<br/>(1080p + 9:16 Reel + EDL)"]
    S6 --> S7["7. MCP QC Gate<br/>(ffprobe + EBU R128 + 4x3 Sheet)"]
    S7 -->|Defects Found| S4
    S7 -->|PASS| OUT["Delivery Bundle<br/>(MP4 + SRT/VTT + Chapters)"]
```

---

## 2. Zero-Dependency MCP Server (`video-editor-mcp` — 10 Tools)

The bundled stdio MCP server ([`scripts/video-editor-mcp.mjs`](../../scripts/video-editor-mcp.mjs), registered in [`mcp_config.json`](../../mcp_config.json)) runs with **zero npm dependencies** and supports both LSP `Content-Length` framing and NDJSON framing across Antigravity, Claude Code, Cursor, Codex, and Gemini CLI:

| # | MCP Tool | Purpose |
| :-: | :--- | :--- |
| 1 | `video_probe_media` | Structured `ffprobe` stream, codec, `pix_fmt`, CFR, bitrate & duration audit |
| 2 | `video_calc_pacing` | Deterministic slow code-scroll duration (`115–140 px/s`), GSAP `y` target & hold math |
| 3 | `video_design_transitions` | 30+ FFmpeg `xfade` + `acrossfade` filter chains, GSAP clip-path wipes & SFX offsets |
| 4 | `video_audio_dsp_plan` | OS mic capture, vocal DSP cleanup, creative FX, BGM beat-grid, SFX alignment & local `lavfi` SFX synthesis |
| 5 | `video_screen_record_plan` | Native Windows/macOS/Linux desktop, window, Wayland & GPU capture + CFR normalization |
| 6 | `video_color_and_vfx_plan` | Green-screen chroma key + despill, spotlight blur, split-screen, speed ramp, stabilization & Rec.709 grading |
| 7 | `video_validate_timeline` | Static audit of HyperFrames HTML & `storyboard.json` (SFX overlaps, `.cam-wrap`, determinism) |
| 8 | `video_run_qc` | Full broadcast QC (`ffprobe`, EBU R128 loudness, `blackdetect`, `silencedetect`, `4x3` contact sheet) |
| 9 | `video_build_chapters_and_srt` | Generates `chapters.txt`, FFmpeg `ffmetadata`, and reading-speed-checked SRT & WebVTT |
| 10 | `video_scaffold_project` | Scaffolds complete `dual`, `promo`, `course`, `reel`, or `podcast` workspaces |

---

## 3. Deterministic Code Readability & Pacing Mathematics

$$\Delta y = \max(0,\; N \cdot h - V), \qquad T_{\text{scroll}} = \frac{\Delta y}{v}, \qquad T_{\text{total}} = T_{\text{hold,start}} + T_{\text{scroll}} + T_{\text{spotlight}} + T_{\text{hold,end}}$$

- Optimal velocity band: **$v \in [115, 140]\;\text{px/s}$** (`~4.0–4.8 lines/s`).
- Curate `45–75` high-signal lines for `1080p` and `18–26` wrapped lines per stacked pane on `1080x1920` Reels.

---

## 4. Broadcast Vocal Chain, Midrange-Carved BGM & Zero-Overlap SFX

```mermaid
sequenceDiagram
    participant M as Raw 48kHz Mic WAV
    participant DSP as Vocal DSP Chain
    participant BGM as BGM Track (BPM Sync)
    participant SFX as Lanes 3 & 4 (Peak SFX)
    participant L as Two-Pass EBU R128

    M->>DSP: HPF 80Hz -> afftdn -> agate -> EQ -> deesser -> acomp -> limiter
    DSP->>BGM: Sidechain trigger + carve -3.5dB @ 2.2kHz on BGM
    SFX->>L: Whoosh / Riser peak aligned to exact visual cut (0 overlaps)
    DSP->>L: Clean speech (-16 LUFS target)
    BGM->>L: Ducked BGM bed (-14 to -18 dB under voice)
    L-->>L: Master stereo 48 kHz (-16 LUFS / -1.5 dBTP or -14 / -1.0 Reels)
```

---

## 5. Dual-Format Safe-Zone & Capture Geometry

| Canvas | Resolution | Capture Source | Safe-Zone Clearance | Code Diff Layout |
| :--- | :---: | :--- | :--- | :--- |
| **Desktop Master** (`16:9`) | `1920 x 1080` | OS `gdigrab`/`avfoundation`/`x11grab` or Playwright `1920x1080` | `top >= 64px`, `bottom >= 88px`, `sides >= 80px` | Side-by-side (`BEFORE` \| `AFTER`) |
| **Vertical Reel** (`9:16`) | `1080 x 1920` | Native mobile `390x844 @ 2x` or stacked two-cam podcast | `top >= 150px`, `bottom >= 300px`, `right >= 120px`, `left >= 48px` | Stacked Top (`BEFORE`) / Bottom (`AFTER`) |
| **Social Square** (`1:1`) | `1080 x 1080` | Dedicated square composition | `>= 64px` all sides | Focused card / compact split |
