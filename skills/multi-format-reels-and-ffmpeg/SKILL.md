---
name: multi-format-reels-and-ffmpeg
description: "Dual-format video mastering for 16:9 widescreen (1920x1080) and native 9:16 vertical mobile Reels/Shorts/TikTok (1080x1920) plus 1:1 square, social safe-zone geometry, and battle-tested cross-platform FFmpeg filter_complex recipes."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: multi-format
---

# Multi-Format Reels, Platform Safe Zones & FFmpeg Mastering Recipes

Modern software releases and online courses need **two native aspect ratios**: a `16:9` desktop/YouTube master (`1920x1080`) AND a `9:16` vertical mobile Reel/Short/TikTok (`1080x1920`). Never crop a `16:9` desktop recording into an illegible vertical sliver — build native vertical compositions!

## 1. Platform Format & Safe-Zone Geometry

| Format | Resolution | FPS | Target Platforms | Safe-Zone Margins (Keep Critical Text/CTAs Inside) |
| :--- | :--- | :--- | :--- | :--- |
| **Widescreen Master** | `1920 x 1080` (`16:9`) | `30` or `60` | YouTube, LMS Courses, Landing Pages, LinkedIn | `top >= 64px`, `bottom >= 88px` (seek bar), `left/right >= 80px` |
| **Vertical Reel / Short** | `1080 x 1920` (`9:16`) | `30` or `60` | Instagram Reels, YouTube Shorts, TikTok, Facebook Reels | `top >= 150px` (status/tabs), **`bottom >= 300px`** (caption/audio bar), **`right >= 120px`** (like/comment/share rail), `left >= 48px` |
| **Social Square** | `1080 x 1080` (`1:1`) | `30` | LinkedIn Feed, X/Twitter, Product Hunt | `>= 64px` all sides |

### Native Vertical Reel (`1080x1920`) Layout Rules
1. **Top Header Band (`y = 155–275px`)**: Compact act pill + bold 2-line title (`44–52px`, high contrast).
2. **Primary Visual Stage (`y = 290–1490px`, usable height `1200px`)**:
   - Live mobile UI recording captured natively at `390x844` / `430x932` inside a crisp rounded device bezel (`border-radius: 36px`), OR
   - **Stacked Before/After Split Diff**: Top Code Pane (`~540px`) → Arrow Transformation Divider (`56px`) → Bottom Code Pane (`~540px`).
3. **Verdict / Proof Strip (`y = 1505–1605px`)**: High-contrast proof pill (`>= 300px` above bottom edge!).
4. **Bottom Reserved Chrome Zone (`y = 1620–1920px`)**: Strictly dark backdrop gradient only — ZERO critical text, buttons, or code!

## 2. Production FFmpeg Encoding Baseline (Universal Playback)

Use these exact flags so output MP4s play flawlessly on iOS Safari, Android Chrome, macOS QuickTime, Windows Media Player, YouTube, Instagram, and TikTok:

```bash
ffmpeg -y -i input.mov \
  -c:v libx264 -profile:v high -level:v 4.1 -preset slow -crf 18 \
  -pix_fmt yuv420p -r 30 -g 60 -bf 2 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart \
  output-master-1080p.mp4
```

Why every flag matters:
- `-pix_fmt yuv420p`: mandatory for QuickTime, iOS, and WhatsApp/Telegram mobile preview (default `yuv444p` renders black on iPhone!).
- `-profile:v high -level:v 4.1`: universally hardware-decoded across older phones and smart TVs.
- `-movflags +faststart`: relocates `moov` atom to byte 0 for instant progressive web streaming.

## 3. Battle-Tested FFmpeg `filter_complex` Recipes

### A. Smooth Concat With Crossfade Transition (`xfade` + `acrossfade`)
```bash
ffmpeg -y -i clip1.mp4 -i clip2.mp4 \
  -filter_complex "\
    [0:v][1:v]xfade=transition=fadeblack:duration=0.45:offset=9.55,format=yuv420p[v];\
    [0:a][1:a]acrossfade=d=0.45:c1=tri:c2=tri[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 18 -c:a aac -b:a 192k -movflags +faststart merged.mp4
```

### B. Picture-in-Picture Instructor Webcam Overlay (Course Lessons)
```bash
ffmpeg -y -i screen-1080p.mp4 -i webcam.mp4 \
  -filter_complex "\
    [1:v]scale=340:340:force_original_aspect_ratio=increase,crop=340:340,format=yuva420p,\
    geq=lum='p(X,Y)':cb='p(X,Y)':cr='p(X,Y)':a='if(lte(hypot(X-170,Y-170),168),255,0)'[cam];\
    [0:v][cam]overlay=W-w-44:H-h-44:shortest=1[out]" \
  -map "[out]" -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart course-pip.mp4
```

### C. Speed Ramp Without Pitch Artifacts (Natural `1.05x–1.5x` Tour Segment)
```bash
ffmpeg -y -i slow-tour.mp4 \
  -filter_complex "[0:v]setpts=PTS/1.25[v];[0:a]atempo=1.25[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k tour-125x.mp4
```

### D. Burn-In UTF-8 Subtitles With Proper Bengali / Arabic / Indic Shaping (`libass`)
```bash
# Always use subtitles/ass filter (HarfBuzz shaping), NEVER drawtext, for Indic/RTL scripts!
ffmpeg -y -i master.mp4 \
  -vf "subtitles=captions.srt:force_style='FontName=Noto Sans Bengali,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00060911,BackColour=&H90060911,BorderStyle=3,Outline=2,MarginV=52'" \
  -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart master-subtitled.mp4
```

### E. Replace / Mux Separately Mastered Audio Track Onto Video
```bash
ffmpeg -y -i rendered-video.mp4 -i mastered-audio.m4a \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart final-delivery.mp4
```

## 4. Windows PowerShell vs Linux/macOS Shell Safety
- In Windows PowerShell 5.1, quote `filter_complex` strings with double quotes and escape paths inside `subtitles='...'` (`C\\:/path/to/captions.srt`), or invoke `ffmpeg` via Node `execFileSync('ffmpeg', [...args])` (`shell: false`) so quoting never breaks across operating systems!
- Always prefer Node `execFileSync` with an argument array for repeatable build scripts.
