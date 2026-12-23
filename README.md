# Video Editor Skill — Pro Video Production, Course & Multi-Format Editing Studio

<p align="center">
  <img src="assets/logo.svg" alt="Video Editor Skill Logo" width="110" />
</p>

**Video Editor Skill (`v1.0.0`)** is a zero-dependency, multi-IDE agent plugin and CLI studio encoding the complete, battle-tested professional video editing & online course production pipeline:

- **7-Stage Director Workflow**: Creative brief → timed beat sheet → live Playwright screen capture → deterministic HyperFrames + GSAP motion graphics → broadcast audio mastering → native dual-format `16:9` + `9:16` export → frame-accurate automated visual QC.
- **Complete Video Course & Tutorial Production**: Curriculum blueprints, 6-beat pedagogical lesson structure, student-friendly `115–140 px/s` code walkthrough pacing, voiceover sidechain ducking, UTF-8/Bengali/Arabic HarfBuzz caption shaping, and YouTube/LMS `chapters.txt` + MP4 chapter muxing.
- **Zero-Dependency CLI (`bin/video-editor-skill.mjs`)**: Code-scroll pacing calculator, project scaffolder (`dual`, `promo`, `course`, `reel`), automated FFmpeg `qc` gate (`ffprobe` + EBU R128 loudness + `4x3` visual contact sheet), and skill installer.
- **Universal Cross-IDE Support**: Antigravity, Claude Code, Cursor, Codex, OpenCode, Gemini CLI, and `npx skills add shamimwhois/video-editor-skill`.

---

## Quick Install

### Universal (`skills.sh` — 79+ AI Agents & IDEs)
```bash
npx skills add shamimwhois/video-editor-skill
```

### Antigravity / Claude Code / Cursor / Codex / Gemini CLI
Clone directly into your agent plugin directory:

```bash
# Antigravity (macOS / Linux)
git clone https://github.com/shamimwhois/video-editor-skill.git ~/.gemini/config/plugins/video-editor-skill

# Antigravity (Windows PowerShell)
git clone https://github.com/shamimwhois/video-editor-skill.git "$env:USERPROFILE\.gemini\config\plugins\video-editor-skill"
```

### Zero-Dependency CLI Commands
```bash
# List all 7 skills, 2 agents, and bundles
node bin/video-editor-skill.mjs list

# Compute exact slow readable code-scroll timing & GSAP tween target
node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125

# Scaffold a dual-format (16:9 + 9:16) promo or video course workspace
node bin/video-editor-skill.mjs scaffold ./my-video --preset dual
node bin/video-editor-skill.mjs scaffold ./my-course --preset course

# Run automated broadcast QC + generate 4x3 visual contact sheet
node bin/video-editor-skill.mjs qc ./dist/final-1080p.mp4 --out-dir ./qc
node bin/video-editor-skill.mjs qc ./dist/reel-1080x1920.mp4 --out-dir ./qc-reel --reel

# Install a specific skill bundle into any project
node bin/video-editor-skill.mjs install --target ./.agents/skills --bundle course
```

---

## Included Skills (7)

| # | Skill | Category | What It Covers |
| :-: | :--- | :--- | :--- |
| 1 | [`video-production-pipeline`](skills/video-production-pipeline/SKILL.md) | Orchestration | Master 7-stage video production workflow, toolchain selection matrix, 4-Act beat architecture, and delivery checklist |
| 2 | [`course-and-tutorial-production`](skills/course-and-tutorial-production/SKILL.md) | Education & Courses | Curriculum layout, 6-beat pedagogical lesson structure, slow code walkthrough math, voiceover ducking, `chapters.txt` + FFmpeg chapter muxing, SRT/VTT captions, and thumbnails |
| 3 | [`playwright-screen-capture`](skills/playwright-screen-capture/SKILL.md) | Capture | Live Playwright Chromium recording (`1920x1080` desktop & native `390x844` mobile), injected studio cursor/touch click ripples, real before-vs-after proof capture, and CFR normalization |
| 4 | [`motion-graphics-and-code-review`](skills/motion-graphics-and-code-review/SKILL.md) | Motion & Visuals | Deterministic HyperFrames + GSAP `window.__timelines` contract, `.cam-wrap` camera zooms, `115–140 px/s` slow code reviews, side-by-side & stacked split diffs, spotlight callouts, lower-thirds |
| 5 | [`audio-sound-design-and-mastering`](skills/audio-sound-design-and-mastering/SKILL.md) | Audio & SFX | 4-lane zero-overlap audio architecture, sonic-peak SFX alignment, seamless bar-aligned `acrossfade` music extension, sidechain ducking, two-pass EBU R128 `loudnorm`, and `AUDIO-CREDITS.md` |
| 6 | [`multi-format-reels-and-ffmpeg`](skills/multi-format-reels-and-ffmpeg/SKILL.md) | Mastering & FFmpeg | Native `16:9` + `9:16` Reels/Shorts/TikTok + `1:1` square workflows, social platform safe-zone geometry, universal `H.264 yuv420p +faststart`, and HarfBuzz/libass UTF-8 subtitle burn-in |
| 7 | [`video-qc-and-delivery`](skills/video-qc-and-delivery/SKILL.md) | Quality Assurance | Automated `ffprobe` codec/CFR check, EBU R128 loudness audit, `blackdetect`/`silencedetect`, `4x3` visual contact-sheet inspection, and final release bundle checklist |

---

## Specialized Agents (2)

- **[`video-director-editor`](agents/video-director-editor.md)** — Full-pipeline director, course producer, screen capture choreographer, motion editor, and broadcast audio master.
- **[`video-qc-auditor`](agents/video-qc-auditor.md)** — Read-only broadcast quality, loudness, code readability velocity, mobile safe-zone, and visual contact-sheet auditor.

---

## Guardrails, Architecture Guide & Templates

- **12 Always-On Guardrails**: [`rules/AGENTS.md`](rules/AGENTS.md)
- **Master Architecture Guide**: [`docs/architecture/complete-video-production-workflow.md`](docs/architecture/complete-video-production-workflow.md)
- **Starter Templates**:
  - [`templates/storyboard-dual.json`](templates/storyboard-dual.json)
  - [`templates/course-curriculum.json`](templates/course-curriculum.json)
  - [`templates/AUDIO-CREDITS.md`](templates/AUDIO-CREDITS.md)
  - [`templates/chapters.txt`](templates/chapters.txt)

---

## Validation & CI/CD

Run the self-contained validator and CLI smoke test suite locally:

```bash
node scripts/validate-plugin.mjs
```

- **CI**: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — validates all 8 cross-IDE manifests, SemVer parity, YAML frontmatter, relative links, secret hygiene, and CLI smoke tests on every push & PR.
- **Release CD**: [`.github/workflows/release.yml`](.github/workflows/release.yml) — automatically validates SemVer tags (`vX.Y.Z`), extracts notes from [`CHANGELOG.md`](CHANGELOG.md), and publishes GitHub Releases.

## License

[MIT](LICENSE) © Shamim ([`@shamimwhois`](https://github.com/shamimwhois))
