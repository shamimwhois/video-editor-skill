#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const CATALOG = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'skills-catalog.json'), 'utf8'));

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

function cmdHelp() {
  console.log(`
${CATALOG.displayName} (v${CATALOG.version})

Usage:
  video-editor-skill list [--json]
  video-editor-skill pacing --lines <N> [--line-height 27] [--viewport 760] [--speed 125] [--hold-start 2.2] [--hold-end 2.0] [--spotlight 0] [--json]
  video-editor-skill scaffold <dir> [--preset dual|promo|course|reel]
  video-editor-skill qc <video.mp4> [--out-dir ./qc] [--reel] [--ffmpeg ffmpeg] [--ffprobe ffprobe] [--json]
  video-editor-skill install [--target ./.agents/skills] [--bundle full|promo|course]
`.trim());
}

function cmdList(flags) {
  if (flags.json) {
    console.log(JSON.stringify(CATALOG, null, 2));
    return;
  }
  console.log(`${CATALOG.displayName} v${CATALOG.version}\n`);
  console.log('Skills:');
  for (const s of CATALOG.skills) {
    console.log(`  - ${s.name.padEnd(34)} [${s.category}] ${s.summary}`);
  }
  console.log('\nAgents:');
  for (const a of CATALOG.agents) {
    console.log(`  - ${a.name.padEnd(34)} ${a.role}`);
  }
  console.log('\nBundles:');
  for (const [bundle, list] of Object.entries(CATALOG.bundles)) {
    console.log(`  - ${bundle.padEnd(10)} (${list.length} skills): ${list.join(', ')}`);
  }
}

export function computeCodePacing({
  lines,
  lineHeightPx = 27,
  viewportPx = 760,
  speedPxPerSec = 125,
  holdStartSec = 2.2,
  holdEndSec = 2.0,
  spotlightHoldSec = 0,
}) {
  if (!Number.isFinite(lines) || lines <= 0) {
    throw new Error('--lines must be a positive number');
  }
  if (!Number.isFinite(lineHeightPx) || lineHeightPx <= 0) {
    throw new Error('--line-height must be a positive number');
  }
  if (!Number.isFinite(viewportPx) || viewportPx <= 0) {
    throw new Error('--viewport must be a positive number');
  }
  if (!Number.isFinite(speedPxPerSec) || speedPxPerSec <= 0) {
    throw new Error('--speed must be a positive number');
  }

  const contentHeightPx = lines * lineHeightPx;
  const scrollDistancePx = Math.max(0, contentHeightPx - viewportPx);
  const scrollDurationSec = scrollDistancePx > 0 ? scrollDistancePx / speedPxPerSec : 0;
  const totalDurationSec = holdStartSec + scrollDurationSec + spotlightHoldSec + holdEndSec;
  const linesPerSec = speedPxPerSec / lineHeightPx;

  let readabilityGrade = 'OPTIMAL';
  if (speedPxPerSec > 160) readabilityGrade = 'TOO_FAST';
  else if (speedPxPerSec > 140) readabilityGrade = 'BRISK';
  else if (speedPxPerSec < 85) readabilityGrade = 'VERY_SLOW';

  return {
    lines,
    lineHeightPx,
    viewportPx,
    contentHeightPx: Math.round(contentHeightPx),
    scrollDistancePx: Math.round(scrollDistancePx),
    gsapTargetY: -Math.round(scrollDistancePx),
    speedPxPerSec: Number(speedPxPerSec.toFixed(1)),
    linesPerSec: Number(linesPerSec.toFixed(2)),
    holdStartSec: Number(holdStartSec.toFixed(2)),
    scrollDurationSec: Number(scrollDurationSec.toFixed(2)),
    spotlightHoldSec: Number(spotlightHoldSec.toFixed(2)),
    holdEndSec: Number(holdEndSec.toFixed(2)),
    totalDurationSec: Number(totalDurationSec.toFixed(2)),
    readabilityGrade,
  };
}

function cmdPacing(flags) {
  const result = computeCodePacing({
    lines: Number(flags.lines ?? 60),
    lineHeightPx: Number(flags['line-height'] ?? 27),
    viewportPx: Number(flags.viewport ?? 760),
    speedPxPerSec: Number(flags.speed ?? 125),
    holdStartSec: Number(flags['hold-start'] ?? 2.2),
    holdEndSec: Number(flags['hold-end'] ?? 2.0),
    spotlightHoldSec: Number(flags.spotlight ?? 0),
  });

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log('Code Walkthrough Pacing Calculator');
  console.log('----------------------------------');
  console.log(`Lines / Height  : ${result.lines} lines x ${result.lineHeightPx}px = ${result.contentHeightPx}px`);
  console.log(`Viewport Window : ${result.viewportPx}px (scroll distance: ${result.scrollDistancePx}px)`);
  console.log(`Velocity        : ${result.speedPxPerSec} px/s (${result.linesPerSec} lines/s) -> [${result.readabilityGrade}]`);
  console.log(`GSAP Target     : tl.to('#code-track', { y: ${result.gsapTargetY}, duration: ${result.scrollDurationSec}, ease: 'none' }, ${result.holdStartSec});`);
  console.log(`Total Scene Dur : ${result.totalDurationSec}s (start hold ${result.holdStartSec}s + scroll ${result.scrollDurationSec}s + spotlight ${result.spotlightHoldSec}s + end hold ${result.holdEndSec}s)`);
}

function cmdScaffold(positionals, flags) {
  const targetArg = positionals[0];
  if (!targetArg) {
    console.error('Error: scaffold requires a target directory path.');
    process.exit(1);
  }
  const preset = String(flags.preset || 'dual').toLowerCase();
  if (!['dual', 'promo', 'course', 'reel'].includes(preset)) {
    console.error(`Error: invalid --preset "${preset}". Choose dual, promo, course, or reel.`);
    process.exit(1);
  }

  const dest = path.resolve(targetArg);
  const dirs = [
    dest,
    path.join(dest, 'assets', 'audio'),
    path.join(dest, 'captures', 'raw'),
    path.join(dest, 'compositions'),
    path.join(dest, 'dist'),
    path.join(dest, 'qc'),
  ];
  if (preset === 'dual' || preset === 'reel') {
    dirs.push(path.join(dest, 'compositions-reel'));
  }
  for (const d of dirs) fs.mkdirSync(d, { recursive: true });

  const tplDir = path.join(PLUGIN_ROOT, 'templates');
  const storyboardSrc = preset === 'course' ? 'course-curriculum.json' : 'storyboard-dual.json';
  fs.copyFileSync(path.join(tplDir, storyboardSrc), path.join(dest, storyboardSrc));
  fs.copyFileSync(path.join(tplDir, 'AUDIO-CREDITS.md'), path.join(dest, 'AUDIO-CREDITS.md'));
  fs.copyFileSync(path.join(tplDir, 'chapters.txt'), path.join(dest, 'chapters.txt'));

  const starterComp = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1920, height=1080" />
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #stage { width: 1920px; height: 1080px; overflow: hidden; background: #060911; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
    #stage { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 20px; text-align: center; padding: 80px; }
    .badge { font-size: 18px; letter-spacing: 0.16em; text-transform: uppercase; color: #38bdf8; border: 1px solid rgba(56,189,248,0.45); padding: 10px 22px; border-radius: 999px; background: rgba(56,189,248,0.1); }
    h1 { font-size: 84px; font-weight: 800; line-height: 1.08; max-width: 1400px; }
    p { font-size: 32px; color: #94a3b8; max-width: 1100px; }
  </style>
</head>
<body>
  <div id="stage" class="clip" data-start="0" data-duration="4.5">
    <div id="badge" class="badge">VIDEO EDITOR SKILL · ${preset.toUpperCase()}</div>
    <h1 id="headline">Ship Crystal-Clear Technical Videos</h1>
    <p id="subcopy">Deterministic motion, slow readable code reviews, and broadcast audio.</p>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    tl.from('#badge', { y: 16, opacity: 0, duration: 0.4, ease: 'power2.out' }, 0.1);
    tl.from('#headline', { y: 28, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0.3);
    tl.from('#subcopy', { y: 20, opacity: 0, duration: 0.45, ease: 'power2.out' }, 0.6);
    window.__timelines['hook'] = tl;
  </script>
</body>
</html>
`;
  fs.writeFileSync(path.join(dest, 'compositions', 'hook.html'), starterComp, 'utf8');

  if (flags.json) {
    console.log(JSON.stringify({ scaffolded: true, preset, destination: dest }, null, 2));
  } else {
    console.log(`Scaffolded "${preset}" video project at: ${dest}`);
    console.log(`  - ${storyboardSrc}`);
    console.log('  - AUDIO-CREDITS.md');
    console.log('  - chapters.txt');
    console.log('  - compositions/hook.html');
  }
}

function parseFraction(frac) {
  if (!frac || typeof frac !== 'string') return 0;
  const parts = frac.split('/').map(Number);
  if (parts.length === 2 && parts[1] > 0) return parts[0] / parts[1];
  return Number(frac) || 0;
}

function cmdQc(positionals, flags) {
  const inputArg = positionals[0];
  if (!inputArg) {
    console.error('Error: qc requires an input video file path.');
    process.exit(1);
  }
  const videoPath = path.resolve(inputArg);
  if (!fs.existsSync(videoPath)) {
    console.error(`Error: input video not found: ${videoPath}`);
    process.exit(1);
  }

  const ffmpegBin = String(flags.ffmpeg || 'ffmpeg');
  const ffprobeBin = String(flags.ffprobe || 'ffprobe');
  const isReel = Boolean(flags.reel);
  const outDir = path.resolve(String(flags['out-dir'] || path.join(path.dirname(videoPath), 'qc-out')));
  fs.mkdirSync(outDir, { recursive: true });

  const probeRaw = execFileSync(
    ffprobeBin,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', videoPath],
    { encoding: 'utf8' }
  );
  const probe = JSON.parse(probeRaw);
  const vStream = (probe.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (probe.streams || []).find((s) => s.codec_type === 'audio');
  const durationSec = Number(probe.format?.duration || vStream?.duration || 0);

  const issues = [];
  const warnings = [];

  if (!vStream) {
    issues.push('Missing video stream.');
  } else {
    if (vStream.codec_name !== 'h264') warnings.push(`Video codec is ${vStream.codec_name} (recommended: h264).`);
    if (vStream.pix_fmt !== 'yuv420p') {
      issues.push(`Pixel format is ${vStream.pix_fmt}; MUST be yuv420p for iOS/Safari/QuickTime compatibility.`);
    }
    const rFps = parseFraction(vStream.r_frame_rate);
    const avgFps = parseFraction(vStream.avg_frame_rate);
    if (rFps > 0 && avgFps > 0 && Math.abs(rFps - avgFps) > 0.5) {
      warnings.push(`Variable frame rate detected (r=${rFps.toFixed(2)}, avg=${avgFps.toFixed(2)}); normalize to CFR.`);
    }
    if (isReel && (vStream.width !== 1080 || vStream.height !== 1920)) {
      warnings.push(`Reel resolution is ${vStream.width}x${vStream.height} (expected native 1080x1920).`);
    }
  }

  let loudness = null;
  if (!aStream) {
    warnings.push('No audio stream detected (confirm if intentional silent clip).');
  } else {
    if (Number(aStream.sample_rate) !== 48000) {
      warnings.push(`Audio sample rate is ${aStream.sample_rate} Hz (recommended: 48000 Hz).`);
    }
    const vDur = Number(vStream?.duration || durationSec);
    const aDur = Number(aStream.duration || durationSec);
    if (Math.abs(vDur - aDur) > 0.35) {
      warnings.push(`A/V duration drift detected: video=${vDur.toFixed(2)}s vs audio=${aDur.toFixed(2)}s.`);
    }
    const targetI = isReel ? -14 : -16;
    const targetTp = isReel ? -1.0 : -1.5;
    const loudRes = spawnSync(
      ffmpegBin,
      ['-hide_banner', '-i', videoPath, '-af', `loudnorm=I=${targetI}:TP=${targetTp}:LRA=11:print_format=json`, '-vn', '-f', 'null', '-'],
      { encoding: 'utf8', shell: false }
    );
    const loudStderr = `${loudRes.stdout || ''}\n${loudRes.stderr || ''}`;
    const match = loudStderr.match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
    if (match) {
      loudness = JSON.parse(match[0]);
      const inputI = Number(loudness.input_i);
      const inputTp = Number(loudness.input_tp);
      if (Number.isFinite(inputTp) && inputTp > -0.8) {
        issues.push(`Audio True Peak is ${inputTp} dBTP (> -0.8 dBTP clipping risk).`);
      }
      if (Number.isFinite(inputI) && Math.abs(inputI - targetI) > 3.0) {
        warnings.push(`Integrated loudness is ${inputI} LUFS (target ${targetI} LUFS +/- 3 LU).`);
      }
    }
  }

  // Scan for sustained unintentional black frames (>= 1.5s)
  const blackRes = spawnSync(
    ffmpegBin,
    ['-hide_banner', '-i', videoPath, '-vf', 'blackdetect=d=1.5:pix_th=0.08', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', shell: false }
  );
  const blackSegments = [];
  for (const m of String(blackRes.stderr || '').matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)) {
    blackSegments.push({
      startSec: Number(m[1]),
      endSec: Number(m[2]),
      durationSec: Number(m[3]),
    });
  }
  if (blackSegments.length > 0) {
    warnings.push(`Detected ${blackSegments.length} sustained black segment(s) >= 1.5s.`);
  }

  // Generate 4x3 visual QC contact sheet
  const contactSheetPath = path.join(outDir, 'contact-sheet.jpg');
  const fpsExpr = durationSec > 0 ? (12 / durationSec).toFixed(6) : '1';
  const tileWidth = isReel ? 270 : 480;
  execFileSync(
    ffmpegBin,
    [
      '-y',
      '-v',
      'error',
      '-i',
      videoPath,
      '-vf',
      `fps=${fpsExpr},scale=${tileWidth}:-1,tile=4x3:padding=6:margin=8:color=#0f172a`,
      '-frames:v',
      '1',
      '-q:v',
      '2',
      contactSheetPath,
    ],
    { stdio: 'ignore' }
  );

  const verdict = issues.length > 0 ? 'FAIL' : warnings.length > 0 ? 'PASS_WITH_WARNINGS' : 'PASS';
  const report = {
    verdict,
    file: videoPath,
    sizeBytes: fs.statSync(videoPath).size,
    durationSec: Number(durationSec.toFixed(2)),
    video: vStream
      ? {
          codec: vStream.codec_name,
          profile: vStream.profile,
          pixFmt: vStream.pix_fmt,
          width: vStream.width,
          height: vStream.height,
          fps: Number(parseFraction(vStream.avg_frame_rate).toFixed(2)),
        }
      : null,
    audio: aStream
      ? {
          codec: aStream.codec_name,
          sampleRate: Number(aStream.sample_rate),
          channels: aStream.channels,
          loudness,
        }
      : null,
    contactSheetPath,
    blackSegments,
    issues,
    warnings,
  };

  const reportPath = path.join(outDir, 'qc-report.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`QC Verdict      : ${verdict}`);
    console.log(`Video           : ${report.video ? `${report.video.width}x${report.video.height} ${report.video.codec} ${report.video.pixFmt} @ ${report.video.fps}fps (${report.durationSec}s)` : 'NONE'}`);
    console.log(`Audio           : ${report.audio ? `${report.audio.codec} ${report.audio.sampleRate}Hz ${report.audio.channels}ch` : 'NONE'}`);
    if (loudness) {
      console.log(`Loudness        : ${loudness.input_i} LUFS | True Peak ${loudness.input_tp} dBTP | LRA ${loudness.input_lra} LU`);
    }
    console.log(`Black Segments  : ${blackSegments.length}`);
    console.log(`Contact Sheet   : ${contactSheetPath}`);
    console.log(`QC Report JSON  : ${reportPath}`);
    if (issues.length) console.log(`Blocking Issues :\n  - ${issues.join('\n  - ')}`);
    if (warnings.length) console.log(`Warnings        :\n  - ${warnings.join('\n  - ')}`);
  }

  if (issues.length > 0) process.exit(2);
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
    const src = path.join(PLUGIN_ROOT, 'skills', skillName);
    const dst = path.join(targetDir, skillName);
    fs.cpSync(src, dst, { recursive: true, force: true });
  }
  console.log(`Installed ${selected.length} "${bundle}" skills into: ${targetDir}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0] || 'help';
  switch (cmd) {
    case 'list':
      cmdList(flags);
      break;
    case 'pacing':
      cmdPacing(flags);
      break;
    case 'scaffold':
      cmdScaffold(positionals.slice(1), flags);
      break;
    case 'qc':
      cmdQc(positionals.slice(1), flags);
      break;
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
}
