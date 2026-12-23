# Video Editor Skill v2.0.0 — Repository & Agent Instructions

This repository ships the **Video Editor Skill (`v2.0.0`)** multi-IDE plugin and **10-tool zero-dependency MCP server (`video-editor-mcp`)**: 12 modular video/audio/VFX/course skills, 4 specialized studio agents, 15 always-on production guardrails (`rules/AGENTS.md`), a zero-dependency CLI (`bin/video-editor-skill.mjs`), starter templates, and a master architecture guide.

## Core Commands

- Validate manifests, skills, agents, links, CLI & live MCP server handshake: `node scripts/validate-plugin.mjs`
- Launch stdio MCP server: `node scripts/video-editor-mcp.mjs`
- List all 12 skills, 4 agents, 10 MCP tools & 5 bundles: `node bin/video-editor-skill.mjs list`
- Calculate slow readable code-scroll timing: `node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125`
- Calculate music BPM beat-grid cut points: `node bin/video-editor-skill.mjs beatgrid --bpm 121.3 --duration 90`
- Generate local copyright-free studio WAV SFX via FFmpeg `lavfi`: `node bin/video-editor-skill.mjs synth-sfx ./assets/audio`
- Generate multi-clip `xfade` transition graph + SFX plan: `node bin/video-editor-skill.mjs transitions --clips 10,12,8 --transition smoothleft`
- Audit HyperFrames HTML or storyboard JSON statically: `node bin/video-editor-skill.mjs validate-timeline ./index.html`
- Run full broadcast QC + `4x3` contact sheet: `node bin/video-editor-skill.mjs qc ./output.mp4 --out-dir ./qc`
- Scaffold a studio workspace (`dual|promo|course|reel|podcast`): `node bin/video-editor-skill.mjs scaffold ./my-video --preset dual`

## Always-On Guardrails

See [`rules/AGENTS.md`](./rules/AGENTS.md) for all 15 production engineering rules.
