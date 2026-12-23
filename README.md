# Video Editor Skill — Complete Pro Video, Audio, VFX, Course & MCP Studio

<p align="center">
  <img src="assets/logo.svg" alt="Video Editor Skill Logo" width="110" />
</p>

**Video Editor Skill (`v2.0.0`)** is an all-in-one, zero-dependency, multi-IDE AI video editing plugin and **10-tool local MCP server (`video-editor-mcp`)** covering **every stage of modern video production**:

- **Screen, Terminal, Browser & Webcam Recording**: Native OS capture (`gdigrab`/`dshow` Windows, `avfoundation` macOS, `x11grab`/Wayland Linux), GPU encoders (`NVENC`/`VideoToolbox`/`QSV`/`VAAPI`), OBS dual-canvas sync, crisp `VHS`/`asciinema` terminal capture, and Playwright browser capture with studio cursor & mobile touch ripples.
- **30+ Transitions, VFX & Cinematic Color Grading**: Multi-clip FFmpeg `xfade` + `acrossfade`, GSAP clip-path wipes, J/L-cuts, green-screen chroma key + `despill`, focus spotlight blur, split-screen grids, optical-flow slow-mo, `vidstab` stabilization, and Rec.709 color grading / 3D LUTs.
- **Voice Recording, Audio DSP Effects, Local SFX Synthesis & BGM Mastery**: Live 48 kHz WAV mic capture, studio vocal cleanup chain (`afftdn` denoise, `agate`, surgical EQ, `deesser`, compressor, limiter), creative audio FX (reverb, radio, podcast warmth, reverse risers, pitch shift), **local copyright-free SFX synthesis via FFmpeg `lavfi`**, BPM beat-grid syncing, midrange-carved BGM sidechain ducking, and two-pass EBU R128 `loudnorm` (`-16`/`-14 LUFS`).
- **Online Courses, Kinetic Captions & AI Smart Editing**: 6-beat pedagogical course curriculum, `115–140 px/s` slow readable code reviews, Whisper word-level viral ASS karaoke captions, HarfBuzz/`libass` Bengali/Arabic/Indic shaping, jump-cut silence removal, multi-cam podcast switching, CMX 3600 EDL export, and automated `4x3` visual contact-sheet QC.

---

## Quick Install

### Universal (`skills.sh` — 79+ AI Agents & IDEs)
```bash
npx skills add shamimwhois/video-editor-skill
```

### Antigravity / Claude Code / Cursor / Codex / Gemini CLI
```bash
# macOS / Linux
git clone https://github.com/shamimwhois/video-editor-skill.git ~/.gemini/config/plugins/video-editor-skill

# Windows PowerShell
git clone https://github.com/shamimwhois/video-editor-skill.git "$env:USERPROFILE\.gemini\config\plugins\video-editor-skill"
```

---

## Bundled Zero-Dependency MCP Server (`video-editor-mcp`)

Registered automatically via [`mcp_config.json`](mcp_config.json) (runs [`scripts/video-editor-mcp.mjs`](scripts/video-editor-mcp.mjs) with zero `npm install` needed):

| Tool | Capability |
| :--- | :--- |
| `video_probe_media` | Inspect codec, resolution, `pix_fmt`, CFR, bitrate, duration & audio streams via `ffprobe` |
| `video_calc_pacing` | Compute slow readable code-scroll timing (`115–140 px/s`) and exact GSAP tween coordinates |
| `video_design_transitions` | Build 30+ FFmpeg `xfade` + `acrossfade` filter chains, GSAP clip-path wipes & peak-aligned SFX plans |
| `video_audio_dsp_plan` | Generate mic capture, vocal DSP cleanup, audio FX, BPM beat-grid, SFX alignment & local `lavfi` SFX synthesis |
| `video_screen_record_plan` | Generate Windows/macOS/Linux desktop, window, Wayland & GPU capture + CFR normalization plans |
| `video_color_and_vfx_plan` | Generate spotlight blur, green-screen chroma key + despill, split screens, speed ramps, stabilization & Rec.709 color grades |
| `video_validate_timeline` | Statically audit HyperFrames HTML & `storyboard.json` for SFX lane overlaps, `.cam-wrap`, and determinism |
| `video_run_qc` | Execute full broadcast QC (`ffprobe`, EBU R128 loudness, `blackdetect`, `silencedetect`, `4x3` contact sheet) |
| `video_build_chapters_and_srt` | Generate `chapters.txt`, FFmpeg `ffmetadata`, and ergonomic SRT/WebVTT subtitles |
| `video_scaffold_project` | Scaffold complete `dual`, `promo`, `course`, `reel`, or `podcast` studio workspaces |

---

## Zero-Dependency Studio CLI (`bin/video-editor-skill.mjs`)

```bash
# List all 12 skills, 4 agents, 10 MCP tools & 5 bundles
node bin/video-editor-skill.mjs list

# Compute slow readable code-scroll timing & GSAP tween
node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125

# Compute music BPM beat-grid cut timestamps
node bin/video-editor-skill.mjs beatgrid --bpm 121.3 --duration 90

# Synthesize 5 copyright-free studio WAV SFX locally via FFmpeg lavfi (zero downloads!)
node bin/video-editor-skill.mjs synth-sfx ./assets/audio

# Align SFX peaks cleanly across zero-overlap Lanes 3 & 4
node bin/video-editor-skill.mjs sfx-align --cuts 4.5,18.2,45.0 --preset whoosh-medium

# Build multi-clip xfade transition graph + GSAP wipe
node bin/video-editor-skill.mjs transitions --clips 10,12,8 --transition smoothleft --duration 0.4

# Generate vocal DSP cleanup + BGM sidechain ducking + loudnorm commands
node bin/video-editor-skill.mjs audio-dsp --mode broadcast-voice --os windows --lufs -16

# Generate native OS screen recording + CFR normalization commands
node bin/video-editor-skill.mjs record-plan --os windows --mode desktop --gpu nvenc

# Generate VFX (spotlight/chroma-key/split-screen/speed-ramp) + Rec.709 grade commands
node bin/video-editor-skill.mjs vfx --vfx chroma-key --grade teal-orange

# Statically audit a HyperFrames composition or storyboard JSON
node bin/video-editor-skill.mjs validate-timeline ./index.html

# Run automated broadcast QC + generate 4x3 visual contact sheet
node bin/video-editor-skill.mjs qc ./dist/final-1080p.mp4 --out-dir ./qc

# Scaffold a studio project (dual, promo, course, reel, or podcast)
node bin/video-editor-skill.mjs scaffold ./my-course --preset course
```

---

## Included Skills (12)

| # | Skill | Category | What It Covers |
| :-: | :--- | :--- | :--- |
| 1 | [`video-production-pipeline`](skills/video-production-pipeline/SKILL.md) | Orchestration | Master 7-stage video director workflow, toolchain matrix & 4-Act beat architecture |
| 2 | [`course-and-tutorial-production`](skills/course-and-tutorial-production/SKILL.md) | Education & Courses | Course curriculum architecture, 6-beat pedagogical lessons, chapters, captions & thumbnails |
| 3 | [`playwright-screen-capture`](skills/playwright-screen-capture/SKILL.md) | Capture | Browser recording (`16:9` & native `9:16`), studio cursor/touch ripples, real runtime proofs & CFR normalization |
| 4 | [`desktop-terminal-and-webcam-recording`](skills/desktop-terminal-and-webcam-recording/SKILL.md) | Capture | Windows/macOS/Linux native screen/window capture, OBS dual-canvas webcam sync, `VHS`/`asciinema` & GPU encoders |
| 5 | [`motion-graphics-and-code-review`](skills/motion-graphics-and-code-review/SKILL.md) | Motion & Visuals | Deterministic HyperFrames + GSAP timelines, `.cam-wrap` zooms, `115–140 px/s` code reviews & split diffs |
| 6 | [`transitions-vfx-and-color-grading`](skills/transitions-vfx-and-color-grading/SKILL.md) | VFX & Color | 30+ `xfade` & GSAP transitions, J/L-cuts, chroma key + despill, spotlight blur, speed ramps, stabilization & Rec.709 LUTs |
| 7 | [`voice-recording-and-audio-fx`](skills/voice-recording-and-audio-fx/SKILL.md) | Audio Production | Multi-OS mic capture, vocal cleanup DSP, creative audio FX, local `lavfi` SFX synthesis & BPM beat-synced BGM |
| 8 | [`audio-sound-design-and-mastering`](skills/audio-sound-design-and-mastering/SKILL.md) | Audio Mastering | 4-lane zero-overlap audio, sonic-peak SFX alignment, `acrossfade` BGM looping, two-pass EBU R128 `loudnorm` & credits |
| 9 | [`kinetic-captions-and-subtitles`](skills/kinetic-captions-and-subtitles/SKILL.md) | Captions | Whisper transcription, viral active-word ASS karaoke Reels captions, ergonomic SRT/VTT & HarfBuzz Bengali/Arabic/Indic |
| 10 | [`multi-format-reels-and-ffmpeg`](skills/multi-format-reels-and-ffmpeg/SKILL.md) | Mastering & FFmpeg | Native `16:9` + `9:16` Reels/Shorts + `1:1` square, platform safe zones, `H.264 yuv420p +faststart` & FFmpeg recipes |
| 11 | [`ai-smart-editing-and-podcast-studio`](skills/ai-smart-editing-and-podcast-studio/SKILL.md) | AI Editing | Automated jump-cut silence removal, long-form → Shorts clipping, multi-cam podcast switching, EDL export & GPU matrix |
| 12 | [`video-qc-and-delivery`](skills/video-qc-and-delivery/SKILL.md) | Quality Assurance | `ffprobe` codec/CFR verification, EBU R128 audit, `blackdetect`/`silencedetect`, `4x3` contact sheet & delivery bundle |

---

## Specialized Studio Agents (4)

- **[`video-director-editor`](agents/video-director-editor.md)** — Full-pipeline director, screen capture choreographer, VFX/transition editor, and broadcast producer.
- **[`audio-sound-engineer`](agents/audio-sound-engineer.md)** — Live mic recording, vocal DSP cleanup, creative audio FX, local SFX synthesis, BGM beat-syncing, and EBU R128 mastering specialist.
- **[`course-and-reels-producer`](agents/course-and-reels-producer.md)** — Online course curriculum architect, kinetic caption designer, jump-cut editor, and long-form-to-Reels repurposing specialist.
- **[`video-qc-auditor`](agents/video-qc-auditor.md)** — Read-only broadcast quality, timeline audit, loudness, safe-zone, and visual contact-sheet auditor.

---

## Guardrails, Architecture Guide & Templates

- **15 Always-On Guardrails**: [`rules/AGENTS.md`](rules/AGENTS.md)
- **Master Architecture Guide**: [`docs/architecture/complete-video-production-workflow.md`](docs/architecture/complete-video-production-workflow.md)
- **Starter Templates**: [`storyboard-dual.json`](templates/storyboard-dual.json), [`course-curriculum.json`](templates/course-curriculum.json), [`podcast-storyboard.json`](templates/podcast-storyboard.json), [`audio-dsp-presets.json`](templates/audio-dsp-presets.json), [`AUDIO-CREDITS.md`](templates/AUDIO-CREDITS.md), [`chapters.txt`](templates/chapters.txt)

---

## Validation & CI/CD

```bash
node scripts/validate-plugin.mjs
```

- **CI**: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — validates all 8 manifests, 12 skills, 4 agents, 10 MCP tools via live JSON-RPC 2.0 handshake, CLI smoke tests, relative links, and secret hygiene.
- **Release CD**: [`.github/workflows/release.yml`](.github/workflows/release.yml) — validates SemVer tag parity and publishes automated GitHub Releases from [`CHANGELOG.md`](CHANGELOG.md).

## License

[MIT](LICENSE) © Shamim ([`@shamimwhois`](https://github.com/shamimwhois))
