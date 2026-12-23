#!/usr/bin/env node
/**
 * Local Zero-Dependency Stdio MCP Server for Video Editor Skill (v2.0.0 — 10 Studio Tools).
 * Supports both Content-Length LSP framing and NDJSON line framing over stdio.
 */
import {
  alignSfxToCuts,
  buildAudioDspPlan,
  buildChaptersAndSubtitles,
  buildColorAndVfxPlan,
  buildScreenRecordPlan,
  computeBeatGrid,
  computeCodePacing,
  designTransitions,
  probeMediaFile,
  runVideoQc,
  scaffoldVideoProject,
  synthesizeStudioSfx,
  validateTimelineFile,
} from '../lib/video-studio-engine.mjs';

const SERVER_INFO = {
  name: 'video-editor-mcp',
  version: '2.0.0',
};

const TOOLS = [
  {
    name: 'video_probe_media',
    description: 'Inspect any local video or audio file with ffprobe (resolution, codec, pix_fmt, CFR check, bitrate, duration, audio sample rate and channels).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Absolute or relative path to media file.' },
        ffprobeBin: { type: 'string', description: 'Optional path to ffprobe binary (defaults to ffprobe).' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'video_calc_pacing',
    description: 'Compute deterministic slow readable code-scroll timing (115-140 px/s optimal band), GSAP target y, and 3-phase hold durations.',
    inputSchema: {
      type: 'object',
      properties: {
        lines: { type: 'number', description: 'Curated visible line count (e.g. 62).' },
        lineHeightPx: { type: 'number', description: 'CSS line-height in px (default 27).' },
        viewportPx: { type: 'number', description: 'Clipped code viewport height in px (default 760).' },
        speedPxPerSec: { type: 'number', description: 'Target scroll velocity px/s (default 125).' },
        holdStartSec: { type: 'number', description: 'Opening reading hold in seconds (default 2.2).' },
        holdEndSec: { type: 'number', description: 'Closing reading hold in seconds (default 2.0).' },
        spotlightHoldSec: { type: 'number', description: 'Mid-scroll spotlight hold seconds (default 0).' },
      },
      required: ['lines'],
    },
  },
  {
    name: 'video_design_transitions',
    description: 'Generate multi-clip FFmpeg xfade + acrossfade filter_complex graphs (30+ transitions), GSAP clip-path wipes, beat cut midpoints, and peak-aligned SFX plans.',
    inputSchema: {
      type: 'object',
      properties: {
        clipDurations: { type: 'array', items: { type: 'number' }, description: 'Ordered array of clip durations in seconds (min 2).' },
        transition: { type: 'string', description: 'FFmpeg xfade name (e.g. smoothleft, fadeblack, dissolve, circleopen, zoomin, pixelize).' },
        durationSec: { type: 'number', description: 'Transition duration in seconds (default 0.4).' },
        includeAudioCrossfade: { type: 'boolean', description: 'Include equal-power audio acrossfade (default true).' },
      },
      required: ['clipDurations'],
    },
  },
  {
    name: 'video_audio_dsp_plan',
    description: 'Generate complete multi-OS microphone recording commands, vocal cleanup DSP chains, creative audio FX (reverb, radio, podcast, pitch, reverse), midrange-carved BGM sidechain ducking, BPM beat-grids, or local lavfi SFX synthesis.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['dsp', 'beatgrid', 'sfx-align', 'synth-sfx'], description: 'Audio sub-action (default dsp).' },
        mode: { type: 'string', description: 'DSP preset: broadcast-voice, podcast, reverb, radio, stereo, reverse-riser, deep-pitch.' },
        os: { type: 'string', enum: ['windows', 'macos', 'linux'], description: 'Target OS for mic recording command.' },
        micDevice: { type: 'string', description: 'Windows dshow microphone device name.' },
        targetLufs: { type: 'number', description: 'Target loudness LUFS (-16 for courses/YouTube, -14 for Reels).' },
        duckDb: { type: 'number', description: 'BGM base attenuation in dB under voice (default -14).' },
        bpm: { type: 'number', description: 'BGM tempo in BPM (for action=beatgrid).' },
        durationSec: { type: 'number', description: 'Timeline duration in seconds (for action=beatgrid).' },
        beatsPerBar: { type: 'number', description: 'Beats per bar (default 4).' },
        cuts: { type: 'array', items: { type: 'number' }, description: 'Cut timestamps in seconds (for action=sfx-align).' },
        preset: { type: 'string', description: 'SFX preset name (for action=sfx-align).' },
        outDir: { type: 'string', description: 'Output folder for synthesized WAV SFX (for action=synth-sfx).' },
        ffmpegBin: { type: 'string', description: 'Optional ffmpeg binary path.' },
      },
    },
  },
  {
    name: 'video_screen_record_plan',
    description: 'Generate verified native desktop, window, Wayland, or GPU-accelerated screen + microphone recording commands and CFR normalization pipelines.',
    inputSchema: {
      type: 'object',
      properties: {
        os: { type: 'string', enum: ['windows', 'macos', 'linux'], description: 'Host operating system.' },
        mode: { type: 'string', enum: ['desktop', 'window', 'wayland'], description: 'Capture mode.' },
        resolution: { type: 'string', description: 'Target resolution WxH (default 1920x1080).' },
        fps: { type: 'number', description: 'Framerate (30 or 60).' },
        micDevice: { type: 'string', description: 'Microphone device label.' },
        windowTitle: { type: 'string', description: 'Exact window title for Windows window capture.' },
        gpu: { type: 'string', enum: ['cpu', 'nvenc', 'videotoolbox', 'qsv', 'vaapi'], description: 'Hardware encoder selection.' },
      },
    },
  },
  {
    name: 'video_color_and_vfx_plan',
    description: 'Generate FFmpeg visual effects (spotlight blur, green-screen chroma key + despill, split-screen, optical-flow speed ramp, vidstab stabilization, watermark) and Rec.709 color grading commands.',
    inputSchema: {
      type: 'object',
      properties: {
        vfx: { type: 'string', enum: ['spotlight', 'chroma-key', 'split-screen', 'speed-ramp', 'stabilize', 'watermark'] },
        grade: { type: 'string', enum: ['clean-tech', 'teal-orange', 'moody-code', 'lut3d'] },
        chromaColor: { type: 'string', description: 'Hex chroma-key color (default 0x00b140).' },
        speedFactor: { type: 'number', description: 'Speed multiplier (<1 slow-mo, >1 timelapse).' },
      },
    },
  },
  {
    name: 'video_validate_timeline',
    description: 'Statically audit a HyperFrames HTML composition or storyboard.json for overlapping same-lane audio clips, direct <video> transforms (missing .cam-wrap), non-deterministic JS, and missing window.__timelines.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to index.html, composition HTML, or storyboard JSON.' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'video_run_qc',
    description: 'Run the full broadcast QC gate on a rendered MP4: ffprobe codec/yuv420p/CFR check, EBU R128 loudness audit, blackdetect & silencedetect scans, and 4x3 visual contact-sheet generation.',
    inputSchema: {
      type: 'object',
      properties: {
        videoPath: { type: 'string', description: 'Path to rendered MP4 file.' },
        outDir: { type: 'string', description: 'Directory to write contact-sheet.jpg and qc-report.json.' },
        isReel: { type: 'boolean', description: 'Set true for 1080x1920 vertical Reels (-14 LUFS target).' },
        ffmpegBin: { type: 'string', description: 'Optional ffmpeg binary path.' },
        ffprobeBin: { type: 'string', description: 'Optional ffprobe binary path.' },
      },
      required: ['videoPath'],
    },
  },
  {
    name: 'video_build_chapters_and_srt',
    description: 'Generate YouTube/LMS chapters.txt, FFmpeg ffmetadata chapters, and reading-speed-validated SRT & WebVTT subtitle tracks (<=42 chars/line, <=17 chars/s).',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Video or lesson title.' },
        isReel: { type: 'boolean', description: 'Use tighter 26-char vertical Reel line limit.' },
        chapters: { type: 'array', items: { type: 'object' }, description: 'Array of { startSec, endSec?, title }.' },
        cues: { type: 'array', items: { type: 'object' }, description: 'Array of { startSec, endSec, text }.' },
      },
    },
  },
  {
    name: 'video_scaffold_project',
    description: 'Scaffold a complete production-ready video workspace (dual, promo, course, reel, or podcast) with storyboard, audio DSP presets, chapters, AUDIO-CREDITS.md, and starter compositions.',
    inputSchema: {
      type: 'object',
      properties: {
        targetDir: { type: 'string', description: 'Target directory to scaffold.' },
        preset: { type: 'string', enum: ['dual', 'promo', 'course', 'reel', 'podcast'], description: 'Workspace preset (default dual).' },
      },
      required: ['targetDir'],
    },
  },
];

function handleToolCall(name, args) {
  switch (name) {
    case 'video_probe_media':
      return probeMediaFile(args);
    case 'video_calc_pacing':
      return computeCodePacing(args);
    case 'video_design_transitions':
      return designTransitions(args);
    case 'video_audio_dsp_plan': {
      const action = args.action || 'dsp';
      if (action === 'beatgrid') return computeBeatGrid(args);
      if (action === 'sfx-align') return alignSfxToCuts(args);
      if (action === 'synth-sfx') return synthesizeStudioSfx(args);
      return buildAudioDspPlan(args);
    }
    case 'video_screen_record_plan':
      return buildScreenRecordPlan(args);
    case 'video_color_and_vfx_plan':
      return buildColorAndVfxPlan(args);
    case 'video_validate_timeline':
      return validateTimelineFile(args.filePath);
    case 'video_run_qc':
      return runVideoQc(args);
    case 'video_build_chapters_and_srt':
      return buildChaptersAndSubtitles(args);
    case 'video_scaffold_project':
      return scaffoldVideoProject(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

let useContentLengthFraming = false;

function writeMessage(msg) {
  const payload = JSON.stringify(msg);
  if (useContentLengthFraming) {
    const byteLen = Buffer.byteLength(payload, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
  } else {
    process.stdout.write(`${payload}\n`);
  }
}

function dispatch(req) {
  const { id, method, params } = req || {};
  if (id === undefined || id === null) return; // Notification
  try {
    if (method === 'initialize') {
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }
    if (method === 'ping') {
      writeMessage({ jsonrpc: '2.0', id, result: {} });
      return;
    }
    if (method === 'tools/list') {
      writeMessage({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }
    if (method === 'tools/call') {
      const result = handleToolCall(params?.name, params?.arguments || {});
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          isError: false,
        },
      });
      return;
    }
    writeMessage({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (err) {
    writeMessage({ jsonrpc: '2.0', id, error: { code: -32000, message: err.message || 'Internal error' } });
  }
}

let buffer = Buffer.alloc(0);
process.stdin.on('data', (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (buffer.length > 0) {
    const str = buffer.toString('utf8');
    if (str.startsWith('Content-Length:')) {
      useContentLengthFraming = true;
      const sepIdx = buffer.indexOf('\r\n\r\n');
      if (sepIdx === -1) break;
      const header = buffer.slice(0, sepIdx).toString('utf8');
      const m = header.match(/Content-Length:\s*(\d+)/i);
      if (!m) {
        buffer = Buffer.alloc(0);
        break;
      }
      const len = Number(m[1]);
      const total = sepIdx + 4 + len;
      if (buffer.length < total) break;
      const body = buffer.slice(sepIdx + 4, total).toString('utf8');
      buffer = buffer.slice(total);
      try {
        dispatch(JSON.parse(body));
      } catch {
        // Ignore malformed frame
      }
    } else {
      const nlIdx = buffer.indexOf('\n');
      if (nlIdx === -1) break;
      const line = buffer.slice(0, nlIdx).toString('utf8').trim();
      buffer = buffer.slice(nlIdx + 1);
      if (!line) continue;
      try {
        dispatch(JSON.parse(line));
      } catch {
        // Ignore malformed line
      }
    }
  }
});
