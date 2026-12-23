---
name: audio-sound-design-and-mastering
description: "Broadcast-grade video sound design and mastering: 4-lane zero-overlap audio architecture, sonic-peak aligned promotional SFX, voiceover sidechain ducking, seamless BGM loop extension, two-pass EBU R128 loudnorm (-16/-14 LUFS), and AUDIO-CREDITS.md licensing provenance."
license: MIT
metadata:
  author: shamimwhois
  version: "1.0.0"
  category: audio-mastering
---

# Audio Sound Design, SFX Alignment & Broadcast Loudness Mastering

Poor audio ruins great visuals immediately. Use this skill to mix voiceovers, background music, and kinetic sound effects to commercial broadcast standards.

## 1. The 4-Lane Zero-Overlap Audio Architecture

Never throw voiceover, music, and SFX onto a single cluttered track. Enforce clean lane separation in both HyperFrames (`data-track-index`) and FFmpeg mixes:

| Lane | Role | Volume Baseline | Overlap Rule |
| :--- | :--- | :--- | :--- |
| **Lane 1** | Voiceover / Instructor Narration | `0 dB` (`-16 LUFS` target) | Never overlap speech clips; trim silences `> 0.7s` |
| **Lane 2** | Continuous Background Music (BGM) | `-16 LUFS` instrumental / `-28 to -32 LUFS` under voiceover | Single seamless track with `fade-in 0.35s` and `fade-out 3.0s` |
| **Lane 3** | Primary Transition & UI SFX (`whoosh`, `ui-click`, `ui-pop`, `riser`) | `0.70–1.05` relative gain | **ZERO overlap on Lane 3** — verify `prev.start + prev.duration <= next.start` |
| **Lane 4** | Secondary Accent & Climax Impact SFX (`impact`, card chimes) | `0.70–1.25` relative gain | Used when an accent lands within `0.8s` of a Lane 3 transition |

## 2. Sonic-Peak SFX Alignment Formula

An unaligned `whoosh` feels amateurish because the loudness peak of a whoosh occurs midway through the clip, NOT at `t = 0.00s`:

```text
sfx_start_time = visual_cut_time - sfx_peak_offset_seconds
```

Typical peak offsets (always verify via FFmpeg waveform or `astats`):
- `whoosh-fast.mp3` (`0.41s`): peak at `~0.09s` → `start = cut - 0.09s`
- `whoosh-medium.mp3` (`0.82s`): peak at `~0.30s` → `start = cut - 0.30s`
- `whoosh-deep.mp3` (`0.83s`): peak at `~0.47s` → `start = cut - 0.47s`
- `riser.mp3` (`1.36s`): ends cleanly AT the climax cut → `start = climax_cut - 1.30s`
- `impact.mp3` (`1.75s`): peak at `0.00s` (transient attack) → `start = climax_cut` (placed on Lane 4 so it never clips Lane 3's riser tail!)
- `ui-click.mp3` (`0.28s`): transient at `0.02s` → `start = click_frame - 0.02s`

## 3. Seamless Music Bed Extension (Loop Without Hard Cuts)

When a 120s stock track needs to cover a 216s film, NEVER hard-loop at `120.0s`. Crossfade cleanly on a musical phrase/bar boundary using FFmpeg `acrossfade`:

```bash
# Calculate bar duration: 1 bar (4 beats) at 121.3 BPM = 4 * (60 / 121.3) = 1.9786s
# Crossfade 2 bars (3.96s) with equal-power curve (qsin)
ffmpeg -y -i bgm-original.mp3 -i bgm-original.mp3 \
  -filter_complex "[0:a]atrim=0:114,asetpts=PTS-STARTPTS[a];[1:a]atrim=6:112,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=3.96:c1=qsin:c2=qsin,atrim=0:218,afade=t=in:st=0:d=0.35,afade=t=out:st=214.5:d=3.5[out]" \
  -map "[out]" -ar 48000 -ac 2 -b:a 192k promo-bgm-218.mp3
```

## 4. Voiceover Cleanup & Sidechain Music Ducking

For courses and narrated demos, clean speech first (HPF + gentle compression), then sidechain-duck the BGM automatically whenever the instructor speaks:

```bash
ffmpeg -y -i voiceover.wav -i bgm.mp3 \
  -filter_complex "\
    [0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,asplit=2[vo_main][vo_sc];\
    [1:a]volume=-14dB[bgm_base];\
    [bgm_base][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=25:release=320[bgm_ducked];\
    [vo_main][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[mix]" \
  -map "[mix]" -ar 48000 -ac 2 mastered-pre.wav
```

## 5. Two-Pass Broadcast EBU R128 Loudness Mastering

Always master final audio in **two passes** (`loudnorm` single-pass distorts dynamics!):

| Target Platform | Integrated (`I`) | True Peak (`TP`) | Loudness Range (`LRA`) |
| :--- | :--- | :--- | :--- |
| YouTube, Online Courses, Product Launch Films | `-16.0 LUFS` | `-1.5 dBTP` | `11 LU` |
| Instagram Reels, TikTok, YouTube Shorts | `-14.0 LUFS` | `-1.0 dBTP` | `9 LU` |

**Pass 1 — Measure exact input statistics**:
```bash
ffmpeg -i mastered-pre.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null -
```

**Pass 2 — Apply linear loudness normalization with measured values**:
```bash
ffmpeg -y -i mastered-pre.wav \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-19.4:measured_TP=-3.1:measured_LRA=8.2:measured_thresh=-30.1:offset=0.4:linear=true:print_format=summary" \
  -ar 48000 -ac 2 -c:a aac -b:a 192k mastered-final.m4a
```

## 6. Licensing & `AUDIO-CREDITS.md` Attribution Ledger

Never ship unverified or copyrighted commercial songs. For every audio file in `assets/audio/`, record in `AUDIO-CREDITS.md`:
- Exact filename (`assets/audio/promo-bgm.mp3`)
- Track title, BPM, and creator/author name
- Source URL
- License type (**CC0 / Public Domain**, **CC BY 4.0** with required attribution string, or **Royalty-Free Commercial Stock License**)
- Mastered format (`48 kHz stereo`, measured LUFS / dBTP)
