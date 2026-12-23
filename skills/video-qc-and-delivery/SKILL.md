---
name: video-qc-and-delivery
description: "Mandatory pre-delivery video quality assurance gate: HyperFrames lint check, ffprobe codec/pixel-format verification, EBU R128 loudness audit, black-frame and silence detection, 4x3 visual contact-sheet generation, keyframe inspection, and final delivery bundle packaging."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: quality-assurance
---

# Video QC Gate & Broadcast Delivery Packaging

A render command exiting with code `0` does **NOT** prove a video is ready to publish. Broken fonts, clipped mobile safe zones, silent audio tracks, `yuv444p` black-screen playback on iOS, unreadable fast scrolls, or frozen frames only show up when you run a real QC gate.

## 1. Automated One-Command QC Gate

Run the bundled zero-dependency QC tool on every rendered MP4:

```bash
node bin/video-editor-skill.mjs qc ./dist/final-1080p.mp4 --out-dir ./qc/1080p
node bin/video-editor-skill.mjs qc ./dist/reel-1080x1920.mp4 --out-dir ./qc/reel --reel
```

What the QC tool inspects and writes into `qc-report.json`:
1. **`ffprobe` Stream Audit**:
   - Video codec (`h264`), pixel format (**must be `yuv420p`**), profile (`High`), exact resolution (`1920x1080` or `1080x1920`), constant frame rate (`r_frame_rate == avg_frame_rate`), bitrate, duration, and `+faststart` (`moov` atom placement).
   - Audio codec (`aac`), sample rate (`48000 Hz`), channels (`2` stereo), audio-vs-video duration drift (`<= 0.25 s`).
2. **EBU R128 Broadcast Loudness Audit (`loudnorm=print_format=json`)**:
   - Measures Integrated Loudness (`input_i`), True Peak (`input_tp`), and Loudness Range (`input_lra`).
   - Flags `WARN` / `FAIL` if True Peak `> -0.8 dBTP` (clipping risk) or Integrated Loudness deviates `> 3 LU` from target (`-16 LUFS` widescreen / `-14 LUFS` Reel).
3. **Anomaly Scans (`blackdetect` & `silencedetect`)**:
   - Flags unexpected sustained black frames (`>= 1.5 s` outside intentional fade-in/out).
   - Flags prolonged unintentional dead air (`>= 4.0 s` below `-50 dB`).
4. **Visual Contact Sheet (`contact-sheet.jpg`)**:
   - Extracts 12 evenly distributed frames (`4 columns x 3 rows`, timestamp-stamped) into one inspectable JPEG so you can visually audit every act in a single image read!

## 2. HyperFrames Composition Pre-Render Gate

Before launching a full MP4 render of any HyperFrames project:
1. Run `npx hyperframes check` and resolve **100% of errors** (and review every warning).
2. Capture keyframe PNG snapshots at every major act, code-diff midpoint, spotlight callout, and end card:
   ```bash
   npx hyperframes snapshot --at 1.5,12,35,58,95,140,212
   ```
3. Visually open and inspect the snapshots — verify:
   - Zero overlapping text, clipped headers, or unescaped code comment artifacts.
   - Code font is crisp, legible, and mid-scroll lines are centered cleanly.
   - Mobile `9:16` Reel keeps all titles, code panes, and verdict cards strictly inside safe zones (`top >= 150px`, `bottom >= 300px`, `right >= 120px`).

## 3. Manual FFmpeg Contact Sheet & Keyframe Commands

If running standalone FFmpeg without the CLI:

```bash
# 4x3 visual contact sheet across entire video
ffmpeg -y -i final.mp4 \
  -vf "fps=12/$(ffprobe -v error -show_entries format=duration -of csv=p=0 final.mp4),scale=480:-1,tile=4x3:padding=6:margin=8:color=#0f172a" \
  -frames:v 1 -q:v 2 qc/contact-sheet.jpg

# Inspect exact critical timestamp (e.g. 58.5s code diff)
ffmpeg -y -ss 58.5 -i final.mp4 -frames:v 1 -q:v 2 qc/frame-58.5s.png

# Detect black segments >= 1.0s
ffmpeg -i final.mp4 -vf "blackdetect=d=1.0:pix_th=0.08" -an -f null -

# Measure EBU R128 loudness JSON
ffmpeg -i final.mp4 -af "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -vn -f null -
```

## 4. Final Delivery Bundle Checklist

Before handing a finished video or course lesson to the client/platform, verify every deliverable exists in `dist/`:

- [ ] `master-1080p.mp4` (`1920x1080`, `H.264 High yuv420p`, `AAC 48kHz 192k`, `+faststart`, `-16 LUFS`)
- [ ] `reel-1080x1920.mp4` (if dual-format: native `9:16`, safe-zone verified, `-14 LUFS`)
- [ ] `thumbnail-1280x720.png` (`< 2 MB`, crisp at `168px` width, no bottom-right text)
- [ ] `chapters.txt` (formatted `MM:SS Title`, starting at `00:00`)
- [ ] `captions.srt` and/or `captions.vtt` (UTF-8, `<= 42 chars/line`, `<= 17 chars/s`)
- [ ] `AUDIO-CREDITS.md` (full royalty-free / CC0 / CC BY 4.0 attribution)
- [ ] `qc/contact-sheet.jpg` + `qc/qc-report.json` (visually inspected, zero critical failures)
