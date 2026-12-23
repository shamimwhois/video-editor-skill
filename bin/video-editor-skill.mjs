#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PLUGIN_ROOT,
  alignSfxToCuts,
  buildAudioDspPlan,
  buildColorAndVfxPlan,
  buildScreenRecordPlan,
  computeBeatGrid,
  computeCodePacing,
  designTransitions,
  loadCatalog,
  probeMediaFile,
  runVideoQc,
  scaffoldVideoProject,
  synthesizeStudioSfx,
  validateTimelineFile,
} from '../lib/video-studio-engine.mjs';

const CATALOG = loadCatalog();

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { positionals, flags };
}

function printOut(data, flags, prettyFn) {
  if (flags.json) {
    console.log(JSON.stringify(data, null, 2));
  } else {
    prettyFn(data);
  }
}

function cmdHelp() {
  console.log(`
${CATALOG.displayName} (v${CATALOG.version})

Usage:
  video-editor-skill list [--json]
  video-editor-skill pacing --lines <N> [--line-height 27] [--viewport 760] [--speed 125] [--json]
  video-editor-skill beatgrid --bpm <120> --duration <60> [--beats-per-bar 4] [--json]
  video-editor-skill sfx-align --cuts 4.5,18.2,45.0 [--preset whoosh-medium] [--json]
  video-editor-skill synth-sfx <out-dir> [--ffmpeg ffmpeg] [--json]
  video-editor-skill transitions --clips 10,12,8 [--transition smoothleft] [--duration 0.4] [--json]
  video-editor-skill audio-dsp [--mode broadcast-voice|podcast|reverb|radio|stereo|reverse-riser|deep-pitch] [--os windows|macos|linux] [--json]
  video-editor-skill record-plan [--os windows|macos|linux] [--mode desktop|window|wayland] [--gpu cpu|nvenc|videotoolbox|qsv|vaapi] [--json]
  video-editor-skill vfx [--vfx spotlight|chroma-key|split-screen|speed-ramp|stabilize|watermark] [--grade clean-tech|teal-orange|moody-code|lut3d] [--json]
  video-editor-skill validate-timeline <file.html|storyboard.json> [--json]
  video-editor-skill probe <media-file> [--ffprobe ffprobe] [--json]
  video-editor-skill qc <video.mp4> [--out-dir ./qc] [--reel] [--ffmpeg ffmpeg] [--ffprobe ffprobe] [--json]
  video-editor-skill scaffold <dir> [--preset dual|promo|course|reel|podcast] [--json]
  video-editor-skill install [--target ./.agents/skills] [--bundle full|promo|course|audio|vfx]
`.trim());
}

function cmdList(flags) {
  printOut(CATALOG, flags, (c) => {
    console.log(`${c.displayName} v${c.version}\n`);
    console.log(`Skills (${c.skills.length}):`);
    for (const s of c.skills) console.log(`  - ${s.name.padEnd(36)} [${s.category}] ${s.summary}`);
    console.log(`\nAgents (${c.agents.length}):`);
    for (const a of c.agents) console.log(`  - ${a.name.padEnd(36)} ${a.role}`);
    console.log(`\nMCP Server: ${c.mcp.serverName} (${c.mcp.tools.length} tools: ${c.mcp.tools.join(', ')})`);
    console.log('\nBundles:');
    for (const [b, list] of Object.entries(c.bundles)) console.log(`  - ${b.padEnd(10)} (${list.length} skills): ${list.join(', ')}`);
  });
}

function cmdInstall(flags) {
  const bundle = String(flags.bundle || 'full');
  const selected = CATALOG.bundles[bundle];
  if (!selected) {
    console.error(`Error: unknown bundle "${bundle}". Available: ${Object.keys(CATALOG.bundles).join(', ')}`);
    process.exit(1);
  }
  const targetDir = path.resolve(String(flags.target || path.join(process.cwd(), '.agents', 'skills')));
  fs.mkdirSync(targetDir, { recursive: true });
  for (const skillName of selected) {
    fs.cpSync(path.join(PLUGIN_ROOT, 'skills', skillName), path.join(targetDir, skillName), { recursive: true, force: true });
  }
  console.log(`Installed ${selected.length} "${bundle}" skills into: ${targetDir}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0] || 'help';

  try {
    switch (cmd) {
      case 'list':
        cmdList(flags);
        break;
      case 'pacing': {
        const res = computeCodePacing({
          lines: Number(flags.lines ?? 60),
          lineHeightPx: Number(flags['line-height'] ?? 27),
          viewportPx: Number(flags.viewport ?? 760),
          speedPxPerSec: Number(flags.speed ?? 125),
          holdStartSec: Number(flags['hold-start'] ?? 2.2),
          holdEndSec: Number(flags['hold-end'] ?? 2.0),
          spotlightHoldSec: Number(flags.spotlight ?? 0),
        });
        printOut(res, flags, (r) => {
          console.log(`Pacing: ${r.lines} lines x ${r.lineHeightPx}px = ${r.contentHeightPx}px | Scroll ${r.scrollDistancePx}px @ ${r.speedPxPerSec} px/s [${r.readabilityGrade}]`);
          console.log(`GSAP  : tl.to('#code-track', { y: ${r.gsapTargetY}, duration: ${r.scrollDurationSec}, ease: 'none' }, ${r.holdStartSec});`);
          console.log(`Total : ${r.totalDurationSec}s`);
        });
        break;
      }
      case 'beatgrid': {
        const res = computeBeatGrid({
          bpm: Number(flags.bpm ?? 120),
          durationSec: Number(flags.duration ?? 60),
          beatsPerBar: Number(flags['beats-per-bar'] ?? 4),
          offsetSec: Number(flags.offset ?? 0),
        });
        printOut(res, flags, (r) => {
          console.log(`Beat Grid: ${r.bpm} BPM (${r.beatIntervalSec}s/beat, ${r.barIntervalSec}s/bar, 2-bar crossfade=${r.recommendedCrossfade2BarsSec}s)`);
          for (const bar of r.bars.slice(0, 12)) {
            console.log(`  Bar ${String(bar.bar).padStart(2, '0')} -> downbeat ${bar.downbeatSec}s | beats [${bar.beatsSec.join(', ')}]`);
          }
          if (r.bars.length > 12) console.log(`  ... ${r.bars.length - 12} more bars (use --json for full list)`);
        });
        break;
      }
      case 'sfx-align': {
        const cuts = String(flags.cuts || '4.5,18.2,45.0').split(',').map(Number);
        const res = alignSfxToCuts({ cuts, preset: String(flags.preset || 'whoosh-medium') });
        printOut(res, flags, (r) => {
          console.log(`Aligned ${r.placements.length} "${r.preset}" SFX clip(s):`);
          for (const p of r.placements) console.log(`  Cut ${p.cutSec}s -> Lane ${p.lane} start=${p.startSec}s (${p.delayMs}ms) | ${p.htmlAudioTag}`);
        });
        break;
      }
      case 'synth-sfx': {
        const outDir = positionals[1] || './assets/audio';
        const res = synthesizeStudioSfx({ outDir, ffmpegBin: String(flags.ffmpeg || 'ffmpeg') });
        printOut(res, flags, (r) => {
          console.log(`Synthesized ${r.count} CC0 studio WAV SFX in ${r.outDir}:`);
          for (const f of r.files) console.log(`  - ${f.name.padEnd(16)} ${f.durationSec}s (peak @ ${f.peakOffsetSec}s) · ${f.sizeBytes} bytes`);
        });
        break;
      }
      case 'transitions': {
        const clipDurations = String(flags.clips || '10,12,8').split(',').map(Number);
        const res = designTransitions({
          clipDurations,
          transition: String(flags.transition || 'smoothleft'),
          durationSec: Number(flags.duration ?? 0.4),
          includeAudioCrossfade: flags['no-audio'] !== true,
        });
        printOut(res, flags, (r) => {
          console.log(`Transition Plan (${r.transition}, ${r.transitionDurationSec}s, total=${r.totalDurationSec}s):`);
          console.log(`FFmpeg: ${r.ffmpegCommand}`);
          console.log(`GSAP  : ${r.gsapClipPathSnippet}`);
        });
        break;
      }
      case 'audio-dsp': {
        const res = buildAudioDspPlan({
          mode: String(flags.mode || 'broadcast-voice'),
          os: String(flags.os || 'windows'),
          micDevice: String(flags.mic || 'Microphone (USB Condenser)'),
          targetLufs: Number(flags.lufs ?? -16),
          duckDb: Number(flags.duck ?? -14),
        });
        printOut(res, flags, (r) => {
          console.log(`Audio DSP Plan (${r.mode} · ${r.os}):`);
          console.log(`Record  : ${r.recordCommand}`);
          console.log(`Process : ${r.applyFxCommand}`);
          console.log(`Duck BGM: ${r.bgmDuckingCommand}`);
          console.log(`Loudnorm: ${r.loudnormPass1}`);
        });
        break;
      }
      case 'record-plan': {
        const res = buildScreenRecordPlan({
          os: String(flags.os || 'windows'),
          mode: String(flags.mode || 'desktop'),
          resolution: String(flags.resolution || '1920x1080'),
          fps: Number(flags.fps ?? 30),
          micDevice: String(flags.mic || 'Microphone (USB Condenser)'),
          windowTitle: String(flags.window || 'Visual Studio Code'),
          gpu: String(flags.gpu || 'cpu'),
        });
        printOut(res, flags, (r) => {
          console.log(`Screen Capture Plan (${r.os} · ${r.mode} · ${r.resolution}@${r.fps}fps · ${r.gpu}):`);
          console.log(`Capture  : ${r.captureCommand}`);
          console.log(`Normalize: ${r.normalizeCfrCommand}`);
        });
        break;
      }
      case 'vfx': {
        const res = buildColorAndVfxPlan({
          vfx: String(flags.vfx || 'spotlight'),
          grade: String(flags.grade || 'clean-tech'),
          chromaColor: String(flags.chroma || '0x00b140'),
          speedFactor: Number(flags.speed ?? 0.5),
        });
        printOut(res, flags, (r) => {
          console.log(`VFX (${r.vfx}): ${r.vfxCommand}`);
          console.log(`Grade (${r.grade}): ${r.gradeCommand}`);
        });
        break;
      }
      case 'validate-timeline': {
        if (!positionals[1]) throw new Error('validate-timeline requires a file path.');
        const res = validateTimelineFile(positionals[1]);
        printOut(res, flags, (r) => {
          console.log(`Timeline Audit [${r.verdict}] (${r.type}): ${r.file}`);
          for (const f of r.findings) console.log(`  [${f.severity}] ${f.rule}: ${f.message}`);
        });
        if (res.verdict === 'FAIL') process.exit(2);
        break;
      }
      case 'probe': {
        if (!positionals[1]) throw new Error('probe requires a media file path.');
        const res = probeMediaFile({ filePath: positionals[1], ffprobeBin: String(flags.ffprobe || 'ffprobe') });
        printOut(res, flags, (r) => console.log(JSON.stringify(r, null, 2)));
        break;
      }
      case 'qc': {
        if (!positionals[1]) throw new Error('qc requires a video file path.');
        const res = runVideoQc({
          videoPath: positionals[1],
          outDir: flags['out-dir'] ? String(flags['out-dir']) : undefined,
          isReel: Boolean(flags.reel),
          ffmpegBin: String(flags.ffmpeg || 'ffmpeg'),
          ffprobeBin: String(flags.ffprobe || 'ffprobe'),
        });
        printOut(res, flags, (r) => {
          console.log(`QC Verdict      : ${r.verdict}`);
          console.log(`Video           : ${r.video ? `${r.video.width}x${r.video.height} ${r.video.codec} ${r.video.pixFmt} @ ${r.video.avgFps}fps (${r.durationSec}s)` : 'NONE'}`);
          console.log(`Audio           : ${r.audio ? `${r.audio.codec} ${r.audio.sampleRate}Hz ${r.audio.channels}ch` : 'NONE'}`);
          if (r.audio?.loudness) {
            console.log(`Loudness        : ${r.audio.loudness.input_i} LUFS | True Peak ${r.audio.loudness.input_tp} dBTP | LRA ${r.audio.loudness.input_lra} LU`);
          }
          console.log(`Black / Silence : ${r.blackSegments.length} black | ${r.silenceSegments.length} silence`);
          console.log(`Contact Sheet   : ${r.contactSheetPath}`);
          console.log(`QC Report JSON  : ${r.reportPath}`);
          if (r.issues.length) console.log(`Issues:\n  - ${r.issues.join('\n  - ')}`);
          if (r.warnings.length) console.log(`Warnings:\n  - ${r.warnings.join('\n  - ')}`);
        });
        if (res.issues.length > 0) process.exit(2);
        break;
      }
      case 'scaffold': {
        if (!positionals[1]) throw new Error('scaffold requires a target directory.');
        const res = scaffoldVideoProject({ targetDir: positionals[1], preset: String(flags.preset || 'dual') });
        printOut(res, flags, (r) => {
          console.log(`Scaffolded "${r.preset}" studio project at: ${r.destination}`);
          for (const f of r.files) console.log(`  - ${f}`);
        });
        break;
      }
      case 'install':
        cmdInstall(flags);
        break;
      case 'help':
      case '--help':
      case '-h':
        cmdHelp();
        break;
      default:
        console.error(`Unknown command: ${cmd}`);
        cmdHelp();
        process.exit(1);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
