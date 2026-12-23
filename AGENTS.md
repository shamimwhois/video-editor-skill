# Video Editor Skill — Repository & Agent Instructions

This repository ships the **Video Editor Skill** multi-IDE plugin (`v1.0.0`): 7 modular video production and course editing skills, 2 specialized agents, 12 always-on production guardrails (`rules/AGENTS.md`), a zero-dependency CLI (`bin/video-editor-skill.mjs`), reusable templates, and a comprehensive architecture guide.

## Core Commands

- Validate plugin manifests, skills, links, and CLI smoke tests: `node scripts/validate-plugin.mjs`
- List all skills & agents: `node bin/video-editor-skill.mjs list`
- Calculate slow readable code-scroll timing: `node bin/video-editor-skill.mjs pacing --lines 62 --line-height 27 --viewport 760 --speed 125`
- Scaffold a new video or course project: `node bin/video-editor-skill.mjs scaffold ./my-video --preset dual`
- Run automated FFmpeg QC & contact-sheet generator: `node bin/video-editor-skill.mjs qc ./output.mp4 --out-dir ./qc`

## Always-On Guardrails

See [`rules/AGENTS.md`](./rules/AGENTS.md) for the full 12-rule production engineering contract.
