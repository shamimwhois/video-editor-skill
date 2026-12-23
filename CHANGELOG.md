# Changelog

All notable changes to **Video Editor Skill** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-23

### Added
- **7 Production Video & Course Editing Skills**:
  - `video-production-pipeline`: 7-stage end-to-end director workflow, toolchain matrix, and 4-Act beat architecture.
  - `course-and-tutorial-production`: Full online course & lesson editing blueprint (curriculum layout, 6-beat pedagogical template, slow code walkthrough math, voiceover ducking, `chapters.txt` + FFmpeg chapter muxing, SRT/VTT captions, thumbnails).
  - `playwright-screen-capture`: Studio-grade desktop (`1920x1080`) and native mobile (`390x844`/`430x932`) Playwright capture with injected cursor/touch click ripples, live before-vs-after proof harness, and CFR normalization.
  - `motion-graphics-and-code-review`: Deterministic HyperFrames + GSAP `window.__timelines` contract, `.cam-wrap` camera choreography, `115–140 px/s` slow code scrolling, side-by-side & stacked split diffs, spotlight callouts, and broadcast lower-thirds.
  - `audio-sound-design-and-mastering`: 4-lane zero-overlap audio architecture, sonic-peak aligned SFX, seamless bar-aligned `acrossfade` music extension, sidechain voiceover ducking, two-pass EBU R128 `loudnorm` (`-16`/`-14 LUFS`), and `AUDIO-CREDITS.md` provenance.
  - `multi-format-reels-and-ffmpeg`: Native dual-format `16:9` + `9:16` Reels/Shorts/TikTok + `1:1` square workflows, social platform safe-zone geometry, universal `H.264 High@4.1 yuv420p +faststart`, and HarfBuzz/libass UTF-8 subtitle burn-in.
  - `video-qc-and-delivery`: Automated `ffprobe` stream/CFR verification, EBU R128 loudness audit, `blackdetect`/`silencedetect`, `4x3` visual contact-sheet inspection, and delivery checklist.
- **2 Specialized Subagents**: `video-director-editor` and read-only `video-qc-auditor`.
- **12 Always-On Production Guardrails**: `rules/AGENTS.md` and `.cursor/rules/video-editor-skill.mdc`.
- **Zero-Dependency CLI (`bin/video-editor-skill.mjs`)**: `list`, `pacing`, `scaffold` (`dual`/`promo`/`course`/`reel`), `qc` (`ffprobe` + EBU R128 + `4x3` contact sheet), and `install`.
- **Master Architecture Guide & Starter Templates**: `docs/architecture/complete-video-production-workflow.md` with Mermaid diagrams + `templates/` JSON, chapters, and audio credits starters.
- **Universal Multi-IDE Distribution & SHA-Pinned CI/CD**: 8 synchronized cross-IDE manifests (Antigravity, Claude Code, Cursor, Codex, OpenCode, Gemini CLI, `skills.sh`), strict `scripts/validate-plugin.mjs` self-test suite, and automated GitHub Actions CI + Release CD workflows.
