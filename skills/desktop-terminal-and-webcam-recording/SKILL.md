---
name: desktop-terminal-and-webcam-recording
description: "Complete native OS screen, window, region, terminal, and webcam recording workflows across Windows (gdigrab/dshow/WASAPI), macOS (avfoundation), Linux (x11grab/PipeWire/wf-recorder), OBS Studio automation, asciinema/VHS crisp terminal capture, dual-stream webcam sync, and GPU hardware encoding."
license: MIT
metadata:
  author: shamimwhois
  version: "2.0.0"
  category: capture
---

# Desktop, Terminal & Webcam Screen Recording Studio

Use this skill whenever capturing native desktop applications, IDEs (VS Code, IntelliJ, Android Studio), full OS monitors, focused regions, CLI terminals, or synchronized instructor webcams alongside screen recordings. (For automated browser-only flows with studio cursor choreography, pair with `playwright-screen-capture`.)

## 1. Pre-Recording Zero-Leak Studio Checklist

Before pressing record on ANY OS:
- Enable **Do Not Disturb / Focus Assist** (zero Slack, WhatsApp, email, or OS toast popups).
- Set display resolution to `1920x1080 @ 100%` (or `2560x1440` at `125%` / macOS HiDPI `1920x1080` logical) so code & UI fonts render razor-sharp without blurry fractional scaling.
- Hide bookmarks bar, close `.env` files, rotate/mask live API keys, and switch browser to a clean demo profile.
- Use **separate audio tracks** (Track 1: Mic Voiceover, Track 2: System/Desktop Audio) whenever recording both voice and app sound so you can clean and duck them independently in post!

## 2. Native OS FFmpeg Capture Recipes (Cross-Platform)

### Windows 10/11 (`gdigrab` + `dshow` Microphone / System Audio)
First enumerate audio/video devices:
```powershell
ffmpeg -list_devices true -f dshow -i dummy
```
Record full `1920x1080` desktop (`30fps`) + microphone into crash-safe Matroska (`.mkv`, never loses footage if interrupted!) with NVENC GPU or fast CPU encoding:
```powershell
# CPU fallback (universal, near-lossless intermediate for editing)
ffmpeg -y -f gdigrab -framerate 30 -video_size 1920x1080 -offset_x 0 -offset_y 0 -draw_mouse 1 -i desktop `
  -f dshow -i audio="Microphone (USB Condenser)" `
  -c:v libx264 -preset ultrafast -crf 15 -pix_fmt yuv420p `
  -c:a pcm_s16le -ar 48000 -ac 2 capture-desktop.mkv

# NVIDIA GPU (NVENC zero-CPU overhead)
ffmpeg -y -f gdigrab -framerate 60 -video_size 1920x1080 -i desktop `
  -f dshow -i audio="Microphone (USB Condenser)" `
  -c:v h264_nvenc -preset p4 -rc constqp -qp 18 -pix_fmt yuv420p `
  -c:a pcm_s16le -ar 48000 -ac 2 capture-desktop-60fps.mkv
```
Record a single application window by title (`title=Visual Studio Code`):
```powershell
ffmpeg -y -f gdigrab -framerate 30 -i title="Visual Studio Code" -c:v libx264 -preset ultrafast -crf 15 -pix_fmt yuv420p ide-capture.mkv
```

### macOS (`avfoundation` — Screen + Mic + VideoToolbox Hardware Encode)
List screen & mic indices first:
```bash
ffmpeg -f avfoundation -list_devices true -i ""
```
Capture Screen `1` + Mic `0` with Apple Silicon hardware acceleration (`h264_videotoolbox`):
```bash
ffmpeg -y -f avfoundation -framerate 30 -capture_cursor 1 -capture_mouse_clicks 1 -i "1:0" \
  -c:v h264_videotoolbox -b:v 18M -pix_fmt yuv420p \
  -c:a pcm_s16le -ar 48000 -ac 2 mac-desktop.mkv
```

### Linux (X11 `x11grab` + PulseAudio/PipeWire, or Wayland `wf-recorder`)
```bash
# X11 + PulseAudio/PipeWire
ffmpeg -y -f x11grab -framerate 30 -video_size 1920x1080 -i :0.0+0,0 \
  -f pulse -i default \
  -c:v libx264 -preset ultrafast -crf 15 -pix_fmt yuv420p \
  -c:a pcm_s16le -ar 48000 -ac 2 linux-desktop.mkv

# Wayland (wlroots / Hyprland / Sway)
wf-recorder -r 30 -c libx264 -p crf=15 -p preset=ultrafast --audio -f wayland-desktop.mkv
```

## 3. Razor-Sharp Terminal Recording (`VHS` & `asciinema`)

Never record a tiny blurry terminal window inside a 4K desktop! For CLI tutorials, DevOps demos, and Rust/Go/Laravel artisan showcases, use scripted vector/high-DPI terminal recorders:

```tape
# demo.tape (Charmbracelet VHS -> deterministic 1080p MP4/GIF)
Output dist/terminal-demo.mp4
Set FontFamily "JetBrains Mono"
Set FontSize 24
Set Width 1920
Set Height 1080
Set Padding 48
Set Framerate 30
Set Theme "TokyoNight"
Set TypingSpeed 45ms

Type "cargo test --release"
Sleep 400ms
Enter
Sleep 4s
```

Run `vhs demo.tape` — produces a crystal-clear, 100% repeatable `1920x1080` terminal video with zero typos and zero desktop clutter!

## 4. Dual-Stream Screen + Webcam Synchronization

For online courses and talking-head technical tutorials, record **screen** and **webcam** as separate high-bitrate streams (or side-by-side double-width `3840x1080` canvas in OBS!) so you can switch smoothly between **Full-Screen Instructor**, **Circular PiP Corner**, and **Full-Screen Code** in post:

1. **Audio Slate Sync**: Clap loudly once at `t = 2.0s` while both mic/webcam and screen audio record, OR record both in one OBS `3840x1080` dual-canvas MKV (Left `1920x1080` = Screen, Right `1920x1080` = Webcam — guaranteed sample-exact 0ms drift!).
2. **Split Dual-Canvas MKV in FFmpeg**:
   ```bash
   ffmpeg -y -i dual-3840x1080.mkv \
     -filter_complex "[0:v]crop=1920:1080:0:0[scr];[0:v]crop=1920:1080:1920:0[cam]" \
     -map "[scr]" -map 0:a:0 -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a copy screen.mp4 \
     -map "[cam]" -map 0:a:0 -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a copy webcam.mp4
   ```

## 5. Remux Crash-Safe MKV → Edit-Ready CFR MP4

Always record into `.mkv` (survives power loss/crash), then remux cleanly to `.mp4` with deterministic keyframes (`-g 30`) for editing:
```bash
ffmpeg -y -i capture-desktop.mkv -vf "fps=30" -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -g 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart capture-cfr.mp4
```
