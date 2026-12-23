---
name: course-and-tutorial-production
description: "Complete video course and technical tutorial production system: curriculum blueprinting, modular lesson beat sheets, student-friendly code walkthrough pacing, narration and ducking, SRT/VTT captions, FFmpeg/YouTube chapter markers, and lesson thumbnail kits."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: course-production
---

# Course & Tutorial Video Production Workflow

Use this skill when designing, scripting, recording, editing, or packaging a full video course, workshop series, YouTube tutorial, or developer onboarding curriculum.

## 1. Course Curriculum Architecture

Organize every course repository predictably so lessons share identical visual grammar, fonts, intro/outro timing, and audio levels:

```text
course-project/
├── curriculum.json           # Course title, modules, lessons, target runtimes, prerequisites
├── brand-tokens.css          # Shared colors, fonts, code theme, safe-zone spacing
├── shared/
│   ├── lesson-intro.html     # Parameterized 3.5s lesson opener (module #, lesson #, title)
│   ├── concept-card.html     # Reusable architecture diagram / bullet reveal template
│   ├── code-walkthrough.html # 115-135 px/s slow code explorer + spotlight callouts
│   ├── quiz-recap.html       # End-of-lesson key takeaways + exercise prompt
│   └── audio/                # Mastered intro sting, chapter chimes, subtle BGM bed
└── modules/
    └── m01-foundations/
        ├── l01-architecture/
        │   ├── beat-sheet.json
        │   ├── script.md
        │   ├── chapters.txt
        │   ├── captions.srt
        │   ├── captures/
        │   └── dist/
        └── ...
```

## 2. The 6-Beat Pedagogical Lesson Template (4–10 Minutes)

Students drop off during rambling intros or chaotic unedited screen recordings. Structure every lesson with strict pedagogical rhythm:

| Beat | Duration | Visual Treatment | Audio & Pacing |
| :--- | :--- | :--- | :--- |
| **1. Outcome Hook** | `0:00–0:15` | Show the finished working feature or result FIRST | Energetic voiceover + subtle intro sting |
| **2. Lesson Title Card** | `0:15–0:19` | Module badge + lesson title + 3 learning goals | Clean whoosh + soft chime |
| **3. Mental Model / Diagram** | `0:19–1:15` | Animated architecture flowchart (progressive node reveal, never wall-of-text slides) | Voiceover clear (`-16 LUFS`), BGM ducked `-14 dB` or off |
| **4. Live Guided Build / Code** | `1:15–6:30` | Focused editor (`>= 18px` font, 40–65 visible lines) + live terminal/browser split; zoom `1.2x` on active function via `.cam-wrap` | Cut dead typing silence (`> 0.6s`), hold newly introduced lines `>= 2.5s`, spotlight callouts `>= 3.5s` |
| **5. Live Verification Proof** | `6:30–7:30` | Run real tests, curl/browser verification, inspect before-vs-after diff | Crisp `ui-pop` on green assertions |
| **6. Recap & Challenge** | `7:30–8:00` | 3 crisp takeaway bullets + hands-on homework prompt + next lesson teaser | Gentle outro music swell (`+4 dB` fade out) |

## 3. Code Readability & Pacing Math (Student Ergonomics)

Use the exact deterministic scroll formula so learners on laptops AND tablets can read every line effortlessly:

```text
scroll_distance_px = max(0, total_lines * line_height_px - viewport_height_px)
scroll_duration_s  = scroll_distance_px / target_velocity_px_per_sec
total_beat_s       = opening_hold_s + scroll_duration_s + spotlight_pause_s + closing_hold_s
```

Recommended constants for `1920x1080` course lessons:
- **Font Size**: `17–19px` monospace (`JetBrains Mono`, `Fira Code`, or `Cascadia Code`), line height `28–32px` (`1.6x`).
- **Target Velocity**: `115–130 px/s` (roughly `3.8–4.5 lines/sec`, never above `150 px/s`).
- **Opening Hold**: `2.0–3.5 s` so viewers read the file header and imports before motion begins.
- **Spotlight Callout Hold**: `3.5–5.0 s` while dimming unfocused lines to `opacity: 0.35`.
- **Closing Hold**: `1.8–2.5 s` before cutting away.

Run the bundled CLI calculator:
```bash
node bin/video-editor-skill.mjs pacing --lines 58 --line-height 30 --viewport 780 --speed 120 --hold-start 2.5 --hold-end 2.0
```

## 4. Narration, Silence Trimming & Voiceover Ducking

- **Target Voiceover Spec**: Mono or Dual-Mono 48 kHz, High-Pass Filter at `80 Hz` (removes desk rumble), gentle de-ess/compression (`ratio=3:1`, `threshold=-18dB`), mastered to **`-16 LUFS / -1.5 dBTP`**.
- **BGM Under Teaching**: Either disable BGM completely during deep coding explanations or duck it `-14 dB` to `-18 dB` below narration using FFmpeg `sidechaincompress` (never let music compete with technical instruction!).
- **Jump-Cut Rhythm**: Trim breathing gaps and compile waits longer than `0.7 s`, bridging cuts with a subtle `1.0x -> 1.08x` punch-in cut or B-roll diagram so edits feel intentional, not jarring.

## 5. Chapter Markers (`chapters.txt` + MP4 Metadata Muxing)

Always ship a `chapters.txt` file (directly pasteable into YouTube descriptions & LMS players):

```text
00:00 What We Are Building (Live Preview)
00:18 Architecture & Request Flow
01:15 Database Migration & Model Setup
03:40 Controller Implementation & Validation
06:25 Live Automated Tests & Verification
07:30 Recap & Practice Exercise
```

Embed real MP4 chapter metadata with FFmpeg (`ffmetadata`):

```ini
;FFMETADATA1
title=Module 01 · Lesson 01 — Architecture & Setup
[CHAPTER]
TIMEBASE=1/1000
START=0
END=18000
title=What We Are Building (Live Preview)
[CHAPTER]
TIMEBASE=1/1000
START=18000
END=75000
title=Architecture & Request Flow
```

```bash
ffmpeg -i lesson-master.mp4 -i chapters.ffmeta -map_metadata 1 -codec copy -movflags +faststart lesson-with-chapters.mp4
```

## 6. Accessible Captions (SRT & WebVTT + Multi-Language Scripts)

Follow broadcast caption legibility limits:
- **Line length**: Maximum `42 characters` per line, maximum `2 lines` per cue.
- **Reading speed**: `<= 17 characters/second` (minimum cue duration `1.2 s`, maximum `6.0 s`).
- **Sync**: Align cues to natural clause boundaries, never straddling a scene cut by `< 150 ms`.
- **Bengali / Arabic / Indic / CJK Scripts**: Always save `.srt` and `.vtt` as UTF-8 (no BOM for WebVTT), and when burning subtitles into video, use ASS/SRT via `subtitles=...` (`libass` + HarfBuzz shaping) with a native script font (e.g., `Noto Sans Bengali`, `Hind Siliguri`, `Noto Naskh Arabic`) — **never** raw `drawtext` without text shaping!

## 7. Course Thumbnail & Series Consistency Kit

Generate a `1280x720` PNG thumbnail (`< 2 MB`) for every lesson using a consistent HTML/Playwright or SVG template:
- Maximum **3–5 bold words** (legible even at `168px` mobile sidebar width).
- Clear **Episode/Lesson badge** (`EP 04`, `M2 · L3`) in top-left (never bottom-right — YouTube's duration pill sits in bottom-right!).
- High contrast (`>= 7:1` headline against background), 1 focal visual (code snippet, architecture icon, or app UI screenshot).
