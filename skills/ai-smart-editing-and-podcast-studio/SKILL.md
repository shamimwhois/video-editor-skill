---
name: ai-smart-editing-and-podcast-studio
description: "Automated AI-assisted video editing workflows: jump-cut silence removal, long-form course/podcast to viral Shorts/Reels auto-clipping, multi-cam active-speaker switching, DaVinci Resolve / Premiere Pro / FCPXML / EDL interoperability, and cross-platform GPU hardware encoding."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: ai-editing
---

# AI Smart Editing, Jump-Cut Automation, Podcast Studio & NLE Export

Use this skill for high-leverage automated editing tasks: stripping dead air from raw recordings, repurposing long courses/podcasts into 60-second viral clips, automating multi-camera speaker cuts, exporting timelines to DaVinci Resolve / Premiere Pro, and accelerating renders with GPU hardware encoding.

## 1. Automated Jump-Cut Silence Remover (Dead-Air Elimination)

Raw tutorial and podcast recordings lose 20–35% of runtime to pauses, retakes, and compile waits. Detect silence boundaries cleanly with `silencedetect`, keep a natural `180 ms` pre/post-roll buffer around speech (so words never sound clipped!), and stitch speech segments:

```bash
# Step 1: Detect all silences below -34 dB lasting >= 0.75 seconds
ffmpeg -i raw-lesson.mp4 -af "silencedetect=noise=-34dB:d=0.75" -f null - 2> silences.log
```

Parse `silence_start` / `silence_end` into kept speech intervals `[(s0, e0), (s1, e1), ...]`, apply `180 ms` padding on each side, and merge adjacent intervals closer than `250 ms` before cutting with FFmpeg `trim`/`atrim` + `concat` (or emit an EDL/FCPXML timeline so the human editor can tweak every cut non-destructively!).

- **Micro-Zoom Jump-Cut Masking**: Alternate speech segments slightly (`1.00x` → `1.07x` punch-in via `.cam-wrap` or FFmpeg `scale=iw*1.07:-1,crop=1920:1080`) on every jump cut so talking-head edits feel dynamic instead of twitchy!

## 2. Long-Form Course / Podcast → Viral Shorts & Reels Clipper

When turning a 30-minute video into 3–5 high-performing `45–60 s` vertical Reels/Shorts:
1. **Score Transcript Moments**: Hunt `transcript.json` for self-contained mini-arcs (`35–65 s`) starting with a **pattern-interrupt hook** (bold claim, surprising bug, dramatic before/after result, or counter-intuitive tip) and ending on a crisp payoff.
2. **True Vertical Reframe**:
   - Single speaker: Crop centered on face (`9:16`) with slight headroom (`eyes on upper-third line y ~ 620px` on `1080x1920`).
   - Two-person podcast: Stack Host A (`1080x960` top) + Guest B (`1080x960` bottom) OR dynamically cut full-frame to the active speaker!
   - Code/UI demo: **Never** crop `16:9` desktop code — re-render the key 20-line snippet inside a native `1080x1920` stacked Reel composition (`multi-format-reels-and-ffmpeg`).
3. **Add Kinetic Captions + `-14 LUFS` Master**: Burn active-word `.ass` captions inside safe zones (`MarginV >= 340px`) and finish with a crisp 2-second CTA end card.

## 3. Multi-Cam Podcast Active-Speaker Switching

For 2-cam or 3-cam podcasts (Cam A: Host, Cam B: Guest, Cam C: Wide Two-Shot):
- Measure short-window RMS audio energy (`astats=metadata=1:reset=15`) on Mic A and Mic B every `0.5 s`.
- Apply **Hysteresis Switching** so cameras don't ping-pong rapidly:
  - Minimum shot hold: **`>= 2.5 seconds`** before switching cameras.
  - Switch to Cam A when `RMS_A > RMS_B + 4 dB` for `>= 0.6 s`.
  - Cut to Wide Two-Shot (Cam C) when both speakers talk/laugh simultaneously (`|RMS_A - RMS_B| < 3 dB` and both `> -26 dBFS`) or every `25–35 s` for visual breathing room.

## 4. Non-Destructive NLE Interoperability (CMX 3600 EDL & FCPXML)

When handing an AI-assembled rough cut to a human editor in **DaVinci Resolve**, **Adobe Premiere Pro**, or **Final Cut Pro**, export a clean **CMX 3600 EDL** (`timeline.edl`):

```text
TITLE: LOCKCODE_COURSE_L01_ROUGHCUT
FCM: NON-DROP FRAME

001  AX       V     C        00:00:02:00 00:00:18:15 00:00:00:00 00:00:16:15
* FROM CLIP NAME: lesson01-raw.mp4
002  AX       V     C        00:00:21:10 00:00:54:00 00:00:16:15 00:00:49:05
* FROM CLIP NAME: lesson01-raw.mp4
```

This lets editors preserve 100% original lossless camera quality and adjust cut points frame-by-frame in their favorite NLE.

## 5. Cross-Platform GPU Hardware Encoding Matrix

Use GPU encoders for rapid drafts and screen capture; prefer `libx264 -crf 17-18` (or `h264_nvenc -cq 18 -preset p6`) for final masters:

| Hardware | H.264 Encoder | Quality Flags | Fallback |
| :--- | :--- | :--- | :--- |
| **NVIDIA (Windows/Linux)** | `h264_nvenc` | `-preset p5 -rc vbr -cq 18 -b:v 0 -pix_fmt yuv420p` | `libx264 -preset medium -crf 18` |
| **Apple Silicon (macOS)** | `h264_videotoolbox` | `-b:v 12M -profile:v high -pix_fmt yuv420p` | `libx264 -preset medium -crf 18` |
| **Intel QuickSync** | `h264_qsv` | `-global_quality 19 -preset medium -pix_fmt yuv420p` | `libx264 -preset medium -crf 18` |
| **AMD / Linux VAAPI** | `h264_vaapi` | `-qp 19 -vf format=nv12,hwupload` | `libx264 -preset medium -crf 18` |
