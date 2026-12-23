---
name: kinetic-captions-and-subtitles
description: "Word-level AI transcription, viral Reels/Shorts karaoke active-word captions, broadcast SRT and WebVTT subtitle authoring, bilingual dual-track captioning, strict reading-speed pacing (<=42 chars/line, <=17 chars/s), and HarfBuzz/libass UTF-8 shaping for Bengali, Arabic, Hindi, and CJK."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: captions
---

# Kinetic Captions, Word-Level Subtitles & Multi-Script Typography

Over 70% of mobile Reels/Shorts and international technical courses are watched muted or with subtitles enabled. Use this skill to produce crystal-clear, accessible, high-retention captions across both desktop courses and viral mobile Reels.

## 1. Broadcast Subtitle Ergonomics (Non-Negotiable Rules)

- **Line Width**: Max `42 characters` per line (`16:9` desktop/YouTube); max `22–26 characters` per line (`9:16` Reels/Shorts).
- **Line Count**: Max `2 lines` on screen simultaneously (1 line preferred for fast kinetic Reels).
- **Reading Speed**: `<= 17 chars/second` (`<= 14 chars/s` for dense technical or translated subtitles).
- **Timing Floor/Ceiling**: Minimum cue duration `1.1 s`, maximum `6.0 s`; minimum `80 ms` gap between consecutive cues so the eye registers the change.
- **Safe-Zone Placement**:
  - `16:9` courses: Bottom-center, `MarginV >= 54px` (clears YouTube/LMS scrub bar).
  - `9:16` Reels/Shorts/TikTok: Center-lower third **`y = 1320–1520px`** (`MarginV >= 340px` above bottom edge so captions NEVER collide with TikTok/Instagram descriptions!).

## 2. Word-Level AI Transcription Pipeline

Extract exact word-level timestamps using `whisper` / `faster-whisper` / `whisper.cpp`:

```bash
# Generates captions.srt, captions.vtt, and word-level transcript.json
whisper master-audio.wav --model medium --word_timestamps True --output_format all --output_dir ./captions
```

Validate cue ergonomics and generate clean `chapters.txt` + `ffmetadata` + SRT/VTT using the bundled MCP tool `video_build_chapters_and_srt`.

## 3. Viral Mobile Reels Active-Word Highlight Captions (ASS Karaoke)

Use Advanced SubStation Alpha (`.ass`) for crisp, hardware-friendly, zero-jitter kinetic word highlighting in FFmpeg:

```ini
[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ReelPop,Inter ExtraBold,64,&H00FFFFFF,&H0038BDF8,&H00060911,&H90060911,-1,0,0,0,100,100,0,0,1,5,2,2,72,132,360,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.00,0:00:02.40,ReelPop,,0,0,0,,{\t(0,120,\fscx108\fscy108)\t(120,240,\fscx100\fscy100)}ENCRYPT {\c&H0038BDF8&}PHP, RUST & GO{\c&H00FFFFFF&}
```

Burn in cleanly with `libass` (full HarfBuzz text shaping!):
```bash
ffmpeg -y -i reel-master.mp4 -vf "ass=captions/reel-kinetic.ass" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart reel-captioned.mp4
```

## 4. Bengali, Arabic, Hindi & Non-Latin Script Integrity

Raw FFmpeg `drawtext` breaks Indic conjunct ligatures (যুক্তবর্ণ in Bengali/Hindi) and RTL Arabic cursive joining!
1. **ALWAYS** render non-Latin scripts via either:
   - **HyperFrames HTML/CSS** (Chromium HarfBuzz + native Google Fonts like `Hind Siliguri`, `Noto Sans Bengali`, `Cairo`, `Noto Naskh Arabic`), OR
   - **FFmpeg `ass=` / `subtitles=` filter** (`libass` compiled with HarfBuzz + FriBidi).
2. **Reset `letter-spacing: 0`** on Bengali, Hindi, Arabic, and Urdu typography — positive `letter-spacing` splits Bengali matras and Arabic joining strokes!
3. **Bilingual Subtitles**: Ship primary `.vtt` (e.g., `captions.bn.vtt`) + secondary `.vtt` (`captions.en.vtt`) as separate soft-muxed MP4 tracks (`-c:s mov_text`) so LMS and YouTube viewers toggle languages freely!
