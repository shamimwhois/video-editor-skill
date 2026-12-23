---
name: voice-recording-and-audio-fx
description: "Complete audio recording, vocal DSP cleanup, creative sound effects, local FFmpeg lavfi SFX synthesis, and BGM beat-grid mixing: Windows/macOS/Linux mic capture, gain staging, denoise/de-ess/EQ/compression chains, reverb/radio/pitch/reverse FX, midrange-carved music ducking, and local studio SFX generation."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: audio-production
---

# Voice Recording, Audio DSP Effects, SFX Synthesis & BGM Mastery

Use this skill for **everything audio** before final loudness mastering (`audio-sound-design-and-mastering`): microphone recording setup, vocal cleanup DSP, creative audio FX, synthesizing custom royalty-free SFX locally with zero downloads, and beat-synced BGM mixing.

## 1. Live Microphone & Voiceover Recording Standards

### Recording Environment & Gain Staging
- **Sample Format**: Record raw narration as uncompressed **48 kHz / 24-bit (or 16-bit) Mono WAV** (`pcm_s24le` or `pcm_s16le`), NEVER compressed MP3!
- **Peak Headroom**: Set mic preamp gain so normal speech peaks between **`-12 dBFS` and `-6 dBFS`** (never clip above `-1 dBFS`).
- **Room Tone Rule**: Record **5 full seconds of silent room tone** at the start of every session — essential for noise profiling and seamless breath/edit fills.
- **Mic Technique**: Position dynamic/condenser mic `12–18 cm` away, angled `30–45°` off-axis with a pop filter to eliminate plosives (`P`/`B`/`T`).

### Direct OS Audio Recording Commands (FFmpeg)
```bash
# Windows (list mics first: ffmpeg -list_devices true -f dshow -i dummy)
ffmpeg -y -f dshow -i audio="Microphone (USB Condenser)" -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav

# macOS (list indices: ffmpeg -f avfoundation -list_devices true -i "")
ffmpeg -y -f avfoundation -i ":0" -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav

# Linux (PulseAudio / PipeWire)
ffmpeg -y -f pulse -i default -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav
```

## 2. Broadcast Vocal Cleanup DSP Chain (Raw Mic → Studio Voice)

Apply in strict **signal-flow order** (Fix problems first → Shape tone → Control dynamics → Limit peaks):

1. **High-Pass Rumble Filter** (`80 Hz`): strips AC hum, desk bumps, sub-bass mud.
2. **Spectral Noise Reduction** (`afftdn=nf=-25` or RNNoise neural model `arnndn=m=sh.rnnn`).
3. **Gentle Noise Gate** (`agate=threshold=0.012:ratio=2.5:attack=10:release=180`): silences keyboard/fan noise between sentences without chopping breath tails.
4. **Surgical Vocal EQ**:
   - Cut boxy mud: `-3.0 dB @ 240 Hz` (`Q=1.4`)
   - Boost clarity/presence: `+2.5 dB @ 3200 Hz` (`Q=1.2`)
   - Add broadcast air: `+1.5 dB` high-shelf `@ 10000 Hz`
5. **De-Esser** (`deesser=i=0.4:m=0.5:f=0.5:s=o`): tames harsh `S`/`SH` sibilance.
6. **Broadcast Compressor + Brickwall Limiter**: smooths quiet/loud words into effortless listening.

One-command studio vocal chain:
```bash
ffmpeg -y -i raw-voiceover.wav \
  -af "\
    highpass=f=80,\
    afftdn=nr=12:nf=-28:tn=1,\
    agate=threshold=0.012:ratio=2.5:attack=10:release=180,\
    equalizer=f=240:t=q:w=1.4:g=-3.0,\
    equalizer=f=3200:t=q:w=1.2:g=2.5,\
    treble=g=1.5:f=10000,\
    deesser=i=0.35:m=0.5:f=0.5:s=o,\
    acompressor=threshold=-18dB:ratio=3.2:attack=8:release=110:makeup=3,\
    alimiter=limit=0.89:attack=5:release=50" \
  -ar 48000 -ac 2 -c:a pcm_s24le studio-voiceover.wav
```

## 3. Creative Audio Effects (FX) Arsenal

| Creative Effect | FFmpeg Filter Chain | Use Case |
| :--- | :--- | :--- |
| **Warm Room Reverb** | `aecho=0.8:0.88:35|70:0.25|0.12` | Trailers, dramatic intros, epic voiceovers |
| **Radio / Telephone / Walkie-Talkie** | `highpass=f=320,lowpass=f=3100,acrusher=bits=10:mode=log:aa=1,acompressor=threshold=-22dB:ratio=6` | Flashbacks, alerts, hacker/terminal comms |
| **Podcast Warmth (Broadcast Proximity)** | `bass=g=3:f=110,equalizer=f=300:t=q:w=1.2:g=-2.5,equalizer=f=4500:t=q:w=1.4:g=2.0` | Courses, interviews, talking-head explainers |
| **Stereo Enhancer (BGM / Synths)** | `extrastereo=m=1.35` | Makes synth pads and trailers sound wide |
| **Reverse Riser / Swell** | `areverse,afade=t=in:st=0:d=1.2` | Turns any cymbal or impact into a pro transition riser |
| **Deep Trailer Pitch Shift** | `asetrate=48000*0.88,aresample=48000,atempo=1.136` | Subtle pitch drop while preserving exact duration |

## 4. Zero-Download Local Studio SFX Synthesis (`lavfi` / CLI)

You can generate crisp, 100% copyright-free studio SFX locally anytime using the bundled CLI:
```bash
node bin/video-editor-skill.mjs synth-sfx ./assets/audio
```
Generates 5 mastered `48 kHz` WAV studio assets using FFmpeg `lavfi` synthesis:
- `ui-click.wav` (`0.18s`): crisp high-tech interface tap transient
- `ui-pop.wav` (`0.38s`): warm melodic notification pop for badge/callout reveals
- `whoosh.wav` (`0.65s`): filtered pink-noise stereo sweep with peak at `0.32s`
- `riser.wav` (`1.40s`): ascending exponential sweep leading into climax cuts
- `sub-impact.wav` (`1.50s`): punchy sub-bass drop (`90 Hz -> 34 Hz`) + crisp transient hit

## 5. BGM Beat-Grid Syncing & Voice-Carved Mixing

Great editors cut **on the beat**! Compute exact bar and beat cut timestamps from track BPM:
```bash
node bin/video-editor-skill.mjs beatgrid --bpm 121.3 --duration 90 --beats-per-bar 4
```
- **Cut on Bar 1 (Downbeat)** for major act transitions; cut on **Beats 2 & 4** for snappy product montage highlights.
- **Midrange Carving Trick (Pro Audio Secret)**: When mixing BGM under a course instructor's voice, carve `-3.5 dB` around `1200–3500 Hz` on the BGM BEFORE sidechain ducking — this keeps the music feeling warm and full while making speech 2x clearer!
  ```bash
  ffmpeg -y -i studio-voiceover.wav -i bgm.mp3 \
    -filter_complex "\
      [0:a]asplit=2[vo][vo_sc];\
      [1:a]equalizer=f=2200:t=q:w=0.9:g=-3.5,volume=-13dB[bgm_carved];\
      [bgm_carved][vo_sc]sidechaincompress=threshold=0.025:ratio=6:attack=20:release=340[bgm_duck];\
      [vo][bgm_duck]amix=inputs=2:duration=first:normalize=0[mix]" \
    -map "[mix]" -ar 48000 -ac 2 mix-pre-master.wav
  ```
- Always finalize the mix with two-pass EBU R128 `loudnorm` (`-16 LUFS` courses/YouTube, `-14 LUFS` Reels) via `audio-sound-design-and-mastering` and log every track in `AUDIO-CREDITS.md`.
