# Changelog

All notable changes to **Video Editor Skill** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-23

### Added
- **10-Tool Zero-Dependency Local MCP Server (`video-editor-mcp`)**:
  - Shipped [`scripts/video-editor-mcp.mjs`](scripts/video-editor-mcp.mjs) + [`mcp_config.json`](mcp_config.json) supporting both LSP `Content-Length` and NDJSON stdio JSON-RPC 2.0 framing with zero external dependencies: `video_probe_media`, `video_calc_pacing`, `video_design_transitions`, `video_audio_dsp_plan`, `video_screen_record_plan`, `video_color_and_vfx_plan`, `video_validate_timeline`, `video_run_qc`, `video_build_chapters_and_srt`, and `video_scaffold_project`.
- **5 New Advanced Video, Audio, VFX & AI Editing Skills (12 Total)**:
  - `desktop-terminal-and-webcam-recording`: Cross-platform OS desktop/window/Wayland capture (`gdigrab`/`dshow`, `avfoundation`, `x11grab`/`wf-recorder`), OBS dual-canvas webcam sync, `VHS`/`asciinema` crisp terminal capture, and GPU hardware encoders.
  - `transitions-vfx-and-color-grading`: 30+ FFmpeg `xfade` + `acrossfade` transitions, GSAP clip-path wipes, J/L-cuts, green-screen chroma key + `despill`, focus spotlight blur, split-screen grids, optical-flow slow-mo, `vidstab` stabilization, and Rec.709 color grading / 3D LUTs.
  - `voice-recording-and-audio-fx`: Live 48 kHz WAV mic capture, studio vocal cleanup DSP chain (`highpass`, `afftdn`, `agate`, EQ, `deesser`, `acompressor`, `alimiter`), creative audio FX (reverb, radio, podcast warmth, reverse risers, pitch shift), local FFmpeg `lavfi` copyright-free SFX synthesis, BPM beat-grid syncing, and midrange-carved BGM sidechain ducking.
  - `kinetic-captions-and-subtitles`: Whisper word-level transcription, viral active-word ASS karaoke Reels captions, ergonomic SRT/VTT (`<= 42 chars/line`, `<= 17 chars/s`), bilingual tracks, and HarfBuzz/`libass` shaping for Bengali, Arabic, Hindi, and CJK.
  - `ai-smart-editing-and-podcast-studio`: Automated jump-cut silence removal, long-form-to-Shorts/Reels auto-clipping, multi-cam active-speaker switching, DaVinci Resolve / Premiere CMX 3600 EDL export, and GPU hardware encoding matrix.
- **2 New Specialized Studio Agents (4 Total)**: `audio-sound-engineer` and `course-and-reels-producer`, plus upgraded `video-director-editor` and `video-qc-auditor` integrated with `video-editor-mcp`.
- **Expanded Modular Engine (`lib/video-studio-engine.mjs`) & CLI Commands**: Added `beatgrid`, `sfx-align`, `synth-sfx` (real local FFmpeg `lavfi` WAV studio SFX synthesis), `transitions`, `audio-dsp`, `record-plan`, `vfx`, `validate-timeline`, `probe`, `silencedetect` inside `qc`, and `--preset podcast` scaffolding.
- **New Templates & Guardrails**: Added `templates/audio-dsp-presets.json` and `templates/podcast-storyboard.json`; expanded `rules/AGENTS.md` and Cursor rules to 15 always-on production guardrails; added live JSON-RPC MCP server handshake testing to `scripts/validate-plugin.mjs`.

## [1.0.0] - 2026-12-23

### Added
- Initial release with 7 core video production and course editing skills, 2 specialized agents (`video-director-editor`, `video-qc-auditor`), 12 always-on guardrails, zero-dependency CLI (`list`, `pacing`, `scaffold`, `qc`, `install`), starter templates, master architecture guide, 8 cross-IDE manifests, and SHA-pinned GitHub Actions CI/CD.
