---
name: transitions-vfx-and-color-grading
description: "Complete visual editing toolkit: 30+ FFmpeg xfade and GSAP clip-path transitions, L-cuts and J-cuts, green-screen chroma keying with spill suppression, spotlight blur and magnifier callouts, split-screen grids, optical-flow speed ramping, stabilization, and cinematic Rec.709 color grading with 3D LUTs."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: vfx-and-color
---

# Transitions, Visual Effects (VFX) & Cinematic Color Grading

Use this skill to transform raw captures into high-production-value films with intentional transitions, studio visual effects, clean chroma keying, dynamic speed ramping, and consistent Rec.709 color grading.

## 1. Intentional Transition Catalog (Never Spam Random Effects!)

Pick **1–2 signature transitions** per project and match every cut to a sound cue (`audio-sound-design-and-mastering`):

| Editorial Beat | FFmpeg `xfade` Transition | Duration | Recommended SFX |
| :--- | :--- | :---: | :--- |
| Standard scene / chapter change | `fadeblack` or `dissolve` | `0.35–0.55 s` | `whoosh-medium` |
| Energetic UI / feature whip-pan | `smoothleft` / `smoothright` / `slideup` | `0.28–0.40 s` | `whoosh-fast` |
| Reveal / spotlight climax | `circleopen` / `radial` / `zoomin` | `0.35–0.50 s` | `riser` → `impact` |
| Tech / cyber / code transform | `pixelize` / `hblur` / `wipeleft` | `0.25–0.38 s` | `whoosh-deep` + `ui-click` |
| Conversational course / interview cut | **Hard Cut + J-Cut / L-Cut** (audio overlaps `0.5–1.2 s`) | `0.00 s` | None (natural flow) |

### Multi-Clip `xfade` Chain (Exact Offset Formula)
For clips with durations `d0, d1, d2` and transition length `td`:
- `offset1 = d0 - td`
- `offset2 = d0 + d1 - 2*td`
```bash
ffmpeg -y -i c0.mp4 -i c1.mp4 -i c2.mp4 \
  -filter_complex "\
    [0:v][1:v]xfade=transition=smoothleft:duration=0.40:offset=9.60[v01];\
    [v01][2:v]xfade=transition=fadeblack:duration=0.45:offset=19.20,format=yuv420p[vout];\
    [0:a][1:a]acrossfade=d=0.40:c1=qsin:c2=qsin[a01];\
    [a01][2:a]acrossfade=d=0.45:c1=qsin:c2=qsin[aout]" \
  -map "[vout]" -map "[aout]" -c:v libx264 -crf 18 -c:a aac -b:a 192k -movflags +faststart edited.mp4
```

### HyperFrames GSAP Clip-Path Wipe (Vector-Sharp Motion Transition)
```javascript
// Smooth diagonal/horizontal curtain reveal between acts (100% deterministic)
tl.fromTo('#next-scene',
  { clipPath: 'inset(0% 0% 0% 100%)' },
  { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.48, ease: 'power3.inOut', immediateRender: false },
  cutTimeSec
);
```

### J-Cut & L-Cut (The Secret to Pro Documentary & Course Flow)
- **J-Cut**: Next clip's audio starts `0.6–1.2 s` BEFORE the visual cut (pulls the viewer smoothly into the next topic).
- **L-Cut**: Current speaker's voice continues `0.6–1.5 s` OVER the B-roll or code reveal of the next clip.

## 2. Production Visual Effects (VFX) Recipes

### A. Green Screen Chroma Key + Spill Suppression (`chromakey` + `despill`)
```bash
ffmpeg -y -i background-1080p.mp4 -i greenscreen-speaker.mp4 \
  -filter_complex "\
    [1:v]chromakey=0x00b140:0.14:0.08,despill=green:mix=0.5:expand=0,format=yuva420p[fg];\
    [0:v][fg]overlay=shortest=1:format=auto[out]" \
  -map "[out]" -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k keyed.mp4
```

### B. Focus Spotlight & Background Blur (Highlight One UI Region!)
Blur and darken the entire screen EXCEPT the target bounding box `(x=360, y=220, w=840, h=420)` during `t = 4..9s`:
```bash
ffmpeg -y -i ui-demo.mp4 \
  -filter_complex "\
    [0:v]split=2[bg][fg];\
    [bg]gblur=sigma=12,eq=brightness=-0.18[dim];\
    [fg]crop=840:420:360:220,drawbox=x=0:y=0:w=iw:h=ih:color=#38bdf8@0.9:t=4[spot];\
    [dim][spot]overlay=360:220:enable='between(t,4,9)'[out]" \
  -map "[out]" -map 0:a? -c:v libx264 -crf 18 -pix_fmt yuv420p spotlight.mp4
```

### C. Synchronized Side-by-Side Split Screen (Before vs After / Multi-Cam)
```bash
ffmpeg -y -i left.mp4 -i right.mp4 \
  -filter_complex "\
    [0:v]scale=960:1080:force_original_aspect_ratio=increase,crop=960:1080[l];\
    [1:v]scale=960:1080:force_original_aspect_ratio=increase,crop=960:1080[r];\
    [l][r]hstack=inputs=2,drawbox=x=958:y=0:w=4:h=1080:color=#1e293b:t=fill[out]" \
  -map "[out]" -c:v libx264 -crf 18 -pix_fmt yuv420p split-screen.mp4
```

### D. Optical-Flow Smooth Slow-Motion (`0.5x`) & Hyperlapse (`4x`)
```bash
# Smooth 0.5x slow-motion with motion-compensated optical interpolation
ffmpeg -y -i action.mp4 -vf "setpts=2.0*PTS,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1" -an -c:v libx264 -crf 17 -pix_fmt yuv420p slowmo-60fps.mp4

# 4x time-lapse with subtle motion blur (tblend)
ffmpeg -y -i long-build.mp4 -vf "setpts=0.25*PTS,tblend=all_mode=average,fps=30" -an -c:v libx264 -crf 18 -pix_fmt yuv420p timelapse.mp4
```

### E. Two-Pass Handheld Video Stabilization (`vidstab`)
```bash
ffmpeg -i shaky.mp4 -vf "vidstabdetect=shakiness=7:accuracy=15:result=transforms.trf" -f null -
ffmpeg -y -i shaky.mp4 -vf "vidstabtransform=input=transforms.trf:smoothing=20:zoom=4,unsharp=5:5:0.8:3:3:0.4" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy stabilized.mp4
```

### F. Brand Watermark / Logo Bug Overlay (Safe-Zone Corner)
```bash
ffmpeg -y -i master.mp4 -i brand-logo.png \
  -filter_complex "[1:v]scale=120:-1,format=rgba,colorchannelmixer=aa=0.72[logo];[0:v][logo]overlay=W-w-44:44[out]" \
  -map "[out]" -map 0:a? -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy branded.mp4
```

## 3. Cinematic Color Grading & Look Presets (Rec.709 Accurate)

Always tag color metadata explicitly (`-colorspace bt709 -color_primaries bt709 -color_trc bt709`) so dark studio UIs and skin tones never shift washed-out on macOS/YouTube!

| Look Preset | FFmpeg Filter Chain | Best For |
| :--- | :--- | :--- |
| **Clean Tech Studio** | `eq=contrast=1.06:saturation=1.08:brightness=0.01,unsharp=3:3:0.35` | SaaS demos, dashboards, tutorials |
| **Cinematic Teal & Orange** | `colorbalance=rs=-0.04:gs=0.02:bs=0.08:rh=0.06:gh=0.02:bh=-0.05,eq=contrast=1.10:saturation=1.12,vignette=PI/5` | Product films, B-roll, talking-head intros |
| **Moody Dark Code** | `curves=preset=darker,eq=contrast=1.08:saturation=1.05,vignette=PI/6` | Security, developer, cyberpunk promos |
| **3D `.cube` LUT Grade** | `lut3d=file=luts/rec709-film.cube:interp=tetrahedral` | Camera log footage (S-Log3, C-Log, Apple Log) |

Use the bundled MCP tool `video_color_and_vfx_plan` or `video_design_transitions` to generate verified, escape-safe filter graphs for any combination.
