import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = path.resolve(__dirname, '..');

export function loadCatalog() {
  return JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'skills-catalog.json'), 'utf8'));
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
  if (!Number.isFinite(lines) || lines <= 0) throw new Error('lines must be a positive number');
  if (!Number.isFinite(lineHeightPx) || lineHeightPx <= 0) throw new Error('lineHeightPx must be positive');
  if (!Number.isFinite(viewportPx) || viewportPx <= 0) throw new Error('viewportPx must be positive');
  if (!Number.isFinite(speedPxPerSec) || speedPxPerSec <= 0) throw new Error('speedPxPerSec must be positive');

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

export function computeBeatGrid({ bpm, durationSec, beatsPerBar = 4, offsetSec = 0 }) {
  if (!Number.isFinite(bpm) || bpm <= 0) throw new Error('bpm must be a positive number');
  if (!Number.isFinite(durationSec) || durationSec <= 0) throw new Error('durationSec must be positive');
  if (!Number.isFinite(beatsPerBar) || beatsPerBar < 1) throw new Error('beatsPerBar must be >= 1');

  const beatSec = 60 / bpm;
  const barSec = beatSec * beatsPerBar;
  const bars = [];
  for (let barIndex = 0; ; barIndex++) {
    const downbeat = offsetSec + barIndex * barSec;
    if (downbeat > durationSec + 0.001) break;
    const beats = [];
    for (let b = 0; b < beatsPerBar; b++) {
      const t = downbeat + b * beatSec;
      if (t <= durationSec + 0.001) beats.push(Number(t.toFixed(3)));
    }
    bars.push({
      bar: barIndex + 1,
      downbeatSec: Number(downbeat.toFixed(3)),
      beatsSec: beats,
    });
  }
  return {
    bpm,
    beatsPerBar,
    beatIntervalSec: Number(beatSec.toFixed(4)),
    barIntervalSec: Number(barSec.toFixed(4)),
    recommendedCrossfade2BarsSec: Number((barSec * 2).toFixed(3)),
    totalBars: bars.length,
    bars,
  };
}

const SFX_PRESETS = {
  'whoosh-fast': { src: 'assets/audio/whoosh-fast.mp3', durationSec: 0.41, peakOffsetSec: 0.09, volume: 0.86 },
  'whoosh-medium': { src: 'assets/audio/whoosh-medium.mp3', durationSec: 0.82, peakOffsetSec: 0.30, volume: 0.88 },
  'whoosh-deep': { src: 'assets/audio/whoosh-deep.mp3', durationSec: 0.83, peakOffsetSec: 0.47, volume: 1.02 },
  'ui-click': { src: 'assets/audio/ui-click.wav', durationSec: 0.18, peakOffsetSec: 0.02, volume: 0.85 },
  'ui-pop': { src: 'assets/audio/ui-pop.wav', durationSec: 0.38, peakOffsetSec: 0.06, volume: 0.80 },
  riser: { src: 'assets/audio/riser.wav', durationSec: 1.40, peakOffsetSec: 1.32, volume: 0.96 },
  impact: { src: 'assets/audio/sub-impact.wav', durationSec: 1.50, peakOffsetSec: 0.00, volume: 1.15 },
};

export function alignSfxToCuts({ cuts = [], preset = 'whoosh-medium' }) {
  const spec = SFX_PRESETS[preset];
  if (!spec) {
    throw new Error(`Unknown SFX preset "${preset}". Choose: ${Object.keys(SFX_PRESETS).join(', ')}`);
  }
  const sorted = [...cuts].map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  let lane3End = -1;
  let lane4End = -1;
  const placements = [];

  for (let i = 0; i < sorted.length; i++) {
    const cutSec = sorted[i];
    const startSec = Math.max(0, Number((cutSec - spec.peakOffsetSec).toFixed(3)));
    const endSec = Number((startSec + spec.durationSec).toFixed(3));
    let lane = 3;
    if (preset === 'impact' || startSec < lane3End) {
      lane = 4;
      if (startSec < lane4End) {
        lane = 5;
      } else {
        lane4End = endSec;
      }
    } else {
      lane3End = endSec;
    }
    const id = `sfx-${preset}-${i + 1}`;
    placements.push({
      id,
      cutSec,
      startSec,
      endSec,
      durationSec: spec.durationSec,
      peakOffsetSec: spec.peakOffsetSec,
      lane,
      delayMs: Math.round(startSec * 1000),
      htmlAudioTag: `<audio id="${id}" class="clip" src="${spec.src}" data-start="${startSec}" data-duration="${spec.durationSec}" data-volume="${spec.volume}" data-track-index="${lane}"></audio>`,
    });
  }

  return { preset, spec, placements };
}

export const SUPPORTED_XFADE_TRANSITIONS = [
  'fade', 'fadeblack', 'fadewhite', 'dissolve', 'wipeleft', 'wiperight', 'wipeup', 'wipedown',
  'slideleft', 'slideright', 'slideup', 'slidedown', 'smoothleft', 'smoothright', 'smoothup', 'smoothdown',
  'circlecrop', 'rectcrop', 'circleopen', 'circleclose', 'vertopen', 'vertclose', 'horzopen', 'horzclose',
  'diagbl', 'diagbr', 'diagtl', 'diagtr', 'pixelize', 'radial', 'hblur', 'zoomin', 'squeezev', 'squeezeh',
];

export function designTransitions({
  clipDurations = [10, 10],
  transition = 'smoothleft',
  durationSec = 0.4,
  includeAudioCrossfade = true,
}) {
  if (!SUPPORTED_XFADE_TRANSITIONS.includes(transition)) {
    throw new Error(`Unsupported xfade transition "${transition}". Supported: ${SUPPORTED_XFADE_TRANSITIONS.join(', ')}`);
  }
  const durs = clipDurations.map(Number).filter((d) => Number.isFinite(d) && d > 0);
  if (durs.length < 2) throw new Error('clipDurations must contain at least 2 positive clip durations');

  const td = Math.max(0.1, Number(durationSec));
  const filters = [];
  const cuts = [];
  let accum = durs[0];
  let prevV = '[0:v]';
  let prevA = '[0:a]';

  for (let i = 1; i < durs.length; i++) {
    const offset = Number((accum - td * i).toFixed(3));
    cuts.push(Number((offset + td / 2).toFixed(3)));
    const isLast = i === durs.length - 1;
    const outV = isLast ? '[vout]' : `[v0${i}]`;
    const formatSuffix = isLast ? ',format=yuv420p' : '';
    filters.push(`${prevV}[${i}:v]xfade=transition=${transition}:duration=${td}:offset=${offset}${formatSuffix}${outV}`);
    prevV = outV;

    if (includeAudioCrossfade) {
      const outA = isLast ? '[aout]' : `[a0${i}]`;
      filters.push(`${prevA}[${i}:a]acrossfade=d=${td}:c1=qsin:c2=qsin${outA}`);
      prevA = outA;
    }
    accum += durs[i];
  }

  const totalDurationSec = Number((durs.reduce((a, b) => a + b, 0) - td * (durs.length - 1)).toFixed(3));
  const inputArgs = durs.map((_, idx) => `-i clip${idx}.mp4`).join(' ');
  const mapArgs = includeAudioCrossfade ? '-map "[vout]" -map "[aout]"' : '-map "[vout]"';
  const ffmpegCommand = `ffmpeg -y ${inputArgs} -filter_complex "${filters.join(';')}" ${mapArgs} -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart output-transitions.mp4`;

  return {
    transition,
    transitionDurationSec: td,
    clipCount: durs.length,
    totalDurationSec,
    cutMidpointsSec: cuts,
    sfxPlan: alignSfxToCuts({ cuts, preset: td <= 0.42 ? 'whoosh-fast' : 'whoosh-medium' }),
    filterComplex: filters.join(';'),
    ffmpegCommand,
    gsapClipPathSnippet: `tl.fromTo('#next-scene', { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: ${td}, ease: 'power3.inOut', immediateRender: false }, ${cuts[0] ?? 0});`,
  };
}

export function buildAudioDspPlan({
  mode = 'broadcast-voice',
  os = 'windows',
  micDevice = 'Microphone (USB Condenser)',
  targetLufs = -16,
  duckDb = -14,
}) {
  const recCommands = {
    windows: `ffmpeg -y -f dshow -i audio="${micDevice}" -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav`,
    macos: 'ffmpeg -y -f avfoundation -i ":0" -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav',
    linux: 'ffmpeg -y -f pulse -i default -ar 48000 -ac 1 -c:a pcm_s24le raw-voiceover.wav',
  };

  const fxPresets = {
    'broadcast-voice': 'highpass=f=80,afftdn=nr=12:nf=-28:tn=1,agate=threshold=0.012:ratio=2.5:attack=10:release=180,equalizer=f=240:t=q:w=1.4:g=-3.0,equalizer=f=3200:t=q:w=1.2:g=2.5,treble=g=1.5:f=10000,deesser=i=0.35:m=0.5:f=0.5:s=o,acompressor=threshold=-18dB:ratio=3.2:attack=8:release=110:makeup=3,alimiter=limit=0.89:attack=5:release=50',
    podcast: 'highpass=f=75,afftdn=nr=10:nf=-30,bass=g=3:f=110,equalizer=f=300:t=q:w=1.2:g=-2.5,equalizer=f=4500:t=q:w=1.4:g=2.0,acompressor=threshold=-17dB:ratio=3:attack=10:release=120:makeup=2.5,alimiter=limit=0.89',
    reverb: 'aecho=0.8:0.88:35|70:0.25|0.12',
    radio: 'highpass=f=320,lowpass=f=3100,acrusher=bits=10:mode=log:aa=1,acompressor=threshold=-22dB:ratio=6',
    stereo: 'extrastereo=m=1.35',
    'reverse-riser': 'areverse,afade=t=in:st=0:d=1.2',
    'deep-pitch': 'asetrate=48000*0.88,aresample=48000,atempo=1.136',
  };

  const filterChain = fxPresets[mode] || fxPresets['broadcast-voice'];
  const targetTp = targetLufs >= -14.5 ? -1.0 : -1.5;

  return {
    mode,
    os,
    recordCommand: recCommands[os] || recCommands.windows,
    filterChain,
    applyFxCommand: `ffmpeg -y -i raw-voiceover.wav -af "${filterChain}" -ar 48000 -ac 2 -c:a pcm_s24le processed-voice.wav`,
    bgmDuckingCommand: `ffmpeg -y -i processed-voice.wav -i bgm.mp3 -filter_complex "[0:a]asplit=2[vo][vo_sc];[1:a]equalizer=f=2200:t=q:w=0.9:g=-3.5,volume=${duckDb}dB[bgm_c];[bgm_c][vo_sc]sidechaincompress=threshold=0.025:ratio=6:attack=20:release=340[bgm_d];[vo][bgm_d]amix=inputs=2:duration=first:normalize=0[mix]" -map "[mix]" -ar 48000 -ac 2 mix-pre-master.wav`,
    loudnormPass1: `ffmpeg -i mix-pre-master.wav -af "loudnorm=I=${targetLufs}:TP=${targetTp}:LRA=11:print_format=json" -f null -`,
    loudnormPass2Template: `ffmpeg -y -i mix-pre-master.wav -af "loudnorm=I=${targetLufs}:TP=${targetTp}:LRA=11:measured_I=<I>:measured_TP=<TP>:measured_LRA=<LRA>:measured_thresh=<THRESH>:offset=<OFFSET>:linear=true" -ar 48000 -ac 2 -c:a aac -b:a 192k master-audio.m4a`,
    availablePresets: Object.keys(fxPresets),
  };
}

export function buildScreenRecordPlan({
  os = 'windows',
  mode = 'desktop',
  resolution = '1920x1080',
  fps = 30,
  micDevice = 'Microphone (USB Condenser)',
  windowTitle = 'Visual Studio Code',
  gpu = 'cpu',
}) {
  const gpuEnc = {
    nvenc: '-c:v h264_nvenc -preset p4 -rc constqp -qp 18 -pix_fmt yuv420p',
    videotoolbox: '-c:v h264_videotoolbox -b:v 18M -pix_fmt yuv420p',
    qsv: '-c:v h264_qsv -global_quality 18 -pix_fmt yuv420p',
    vaapi: '-c:v h264_vaapi -qp 18',
    cpu: '-c:v libx264 -preset ultrafast -crf 15 -pix_fmt yuv420p',
  }[gpu] || '-c:v libx264 -preset ultrafast -crf 15 -pix_fmt yuv420p';

  let captureCommand = '';
  if (mode === 'window' && os === 'windows') {
    captureCommand = `ffmpeg -y -f gdigrab -framerate ${fps} -draw_mouse 1 -i title="${windowTitle}" -f dshow -i audio="${micDevice}" ${gpuEnc} -c:a pcm_s16le -ar 48000 -ac 2 window-capture.mkv`;
  } else if (os === 'windows') {
    captureCommand = `ffmpeg -y -f gdigrab -framerate ${fps} -video_size ${resolution} -offset_x 0 -offset_y 0 -draw_mouse 1 -i desktop -f dshow -i audio="${micDevice}" ${gpuEnc} -c:a pcm_s16le -ar 48000 -ac 2 desktop-capture.mkv`;
  } else if (os === 'macos') {
    captureCommand = `ffmpeg -y -f avfoundation -framerate ${fps} -capture_cursor 1 -capture_mouse_clicks 1 -i "1:0" ${gpuEnc} -c:a pcm_s16le -ar 48000 -ac 2 desktop-capture.mkv`;
  } else if (mode === 'wayland') {
    captureCommand = `wf-recorder -r ${fps} -c libx264 -p crf=15 -p preset=ultrafast --audio -f desktop-capture.mkv`;
  } else {
    captureCommand = `ffmpeg -y -f x11grab -framerate ${fps} -video_size ${resolution} -i :0.0+0,0 -f pulse -i default ${gpuEnc} -c:a pcm_s16le -ar 48000 -ac 2 desktop-capture.mkv`;
  }

  return {
    os,
    mode,
    resolution,
    fps,
    gpu,
    captureCommand,
    normalizeCfrCommand: `ffmpeg -y -i desktop-capture.mkv -vf "fps=${fps},scale=${resolution.replace('x', ':')}:force_original_aspect_ratio=decrease,pad=${resolution.replace('x', ':')}:(ow-iw)/2:(oh-ih)/2:color=#060911" -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -g ${fps} -keyint_min ${fps} -sc_threshold 0 -c:a aac -b:a 192k -ar 48000 -movflags +faststart desktop-cfr.mp4`,
    zeroLeakChecklist: [
      'Enable Do Not Disturb / Focus Assist',
      'Close .env files and mask live API keys/passwords',
      'Set display scale to 100% (or clean 2x HiDPI)',
      'Record into crash-safe .mkv with uncompressed 48 kHz PCM audio first',
    ],
  };
}

export function buildColorAndVfxPlan({
  vfx = 'spotlight',
  grade = 'clean-tech',
  chromaColor = '0x00b140',
  spotlightBox = { x: 360, y: 220, w: 840, h: 420, startSec: 4, endSec: 9 },
  speedFactor = 0.5,
}) {
  const gradeMap = {
    'clean-tech': 'eq=contrast=1.06:saturation=1.08:brightness=0.01,unsharp=3:3:0.35',
    'teal-orange': 'colorbalance=rs=-0.04:gs=0.02:bs=0.08:rh=0.06:gh=0.02:bh=-0.05,eq=contrast=1.10:saturation=1.12,vignette=PI/5',
    'moody-code': 'curves=preset=darker,eq=contrast=1.08:saturation=1.05,vignette=PI/6',
    lut3d: 'lut3d=file=luts/rec709-film.cube:interp=tetrahedral',
  };
  const gradeFilter = gradeMap[grade] || gradeMap['clean-tech'];

  const vfxMap = {
    spotlight: `ffmpeg -y -i input.mp4 -filter_complex "[0:v]split=2[bg][fg];[bg]gblur=sigma=12,eq=brightness=-0.18[dim];[fg]crop=${spotlightBox.w}:${spotlightBox.h}:${spotlightBox.x}:${spotlightBox.y},drawbox=x=0:y=0:w=iw:h=ih:color=#38bdf8@0.9:t=4[spot];[dim][spot]overlay=${spotlightBox.x}:${spotlightBox.y}:enable='between(t,${spotlightBox.startSec},${spotlightBox.endSec})'[out]" -map "[out]" -map 0:a? -c:v libx264 -crf 18 -pix_fmt yuv420p spotlight-out.mp4`,
    'chroma-key': `ffmpeg -y -i bg.mp4 -i greenscreen.mp4 -filter_complex "[1:v]chromakey=${chromaColor}:0.14:0.08,despill=green:mix=0.5:expand=0,format=yuva420p[fg];[0:v][fg]overlay=shortest=1:format=auto[out]" -map "[out]" -map 1:a? -c:v libx264 -crf 18 -pix_fmt yuv420p keyed-out.mp4`,
    'split-screen': 'ffmpeg -y -i left.mp4 -i right.mp4 -filter_complex "[0:v]scale=960:1080:force_original_aspect_ratio=increase,crop=960:1080[l];[1:v]scale=960:1080:force_original_aspect_ratio=increase,crop=960:1080[r];[l][r]hstack=inputs=2,drawbox=x=958:y=0:w=4:h=1080:color=#1e293b:t=fill[out]" -map "[out]" -c:v libx264 -crf 18 -pix_fmt yuv420p split-out.mp4',
    'speed-ramp': `ffmpeg -y -i input.mp4 -vf "setpts=${(1 / Math.max(0.1, Number(speedFactor))).toFixed(3)}*PTS${Number(speedFactor) < 1 ? ',minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1' : ',tblend=all_mode=average,fps=30'}" -an -c:v libx264 -crf 17 -pix_fmt yuv420p speed-out.mp4`,
    stabilize: 'ffmpeg -i shaky.mp4 -vf "vidstabdetect=shakiness=7:accuracy=15:result=transforms.trf" -f null - && ffmpeg -y -i shaky.mp4 -vf "vidstabtransform=input=transforms.trf:smoothing=20:zoom=4,unsharp=5:5:0.8:3:3:0.4" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy stabilized.mp4',
    watermark: 'ffmpeg -y -i master.mp4 -i logo.png -filter_complex "[1:v]scale=120:-1,format=rgba,colorchannelmixer=aa=0.72[logo];[0:v][logo]overlay=W-w-44:44[out]" -map "[out]" -map 0:a? -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy watermarked.mp4',
  };

  return {
    vfx,
    grade,
    gradeFilter,
    gradeCommand: `ffmpeg -y -i input.mp4 -vf "${gradeFilter}" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart graded.mp4`,
    vfxCommand: vfxMap[vfx] || vfxMap.spotlight,
    availableVfx: Object.keys(vfxMap),
    availableGrades: Object.keys(gradeMap),
  };
}

export function synthesizeStudioSfx({ outDir, ffmpegBin = 'ffmpeg' }) {
  const dest = path.resolve(outDir);
  fs.mkdirSync(dest, { recursive: true });

  const recipes = [
    {
      name: 'ui-click.wav',
      durationSec: 0.18,
      peakOffsetSec: 0.02,
      args: ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=1850:duration=0.045', '-af', 'afade=t=in:st=0:d=0.004,afade=t=out:st=0.012:d=0.033,apad=whole_dur=0.18,volume=0.55', '-ar', '48000', '-ac', '2'],
    },
    {
      name: 'ui-pop.wav',
      durationSec: 0.38,
      peakOffsetSec: 0.06,
      args: ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'aevalsrc=0.45*sin(2*PI*(520+680*t)*t)*exp(-9*t):s=48000:d=0.38', '-af', 'highpass=f=180,afade=t=in:st=0:d=0.01,afade=t=out:st=0.22:d=0.16', '-ar', '48000', '-ac', '2'],
    },
    {
      name: 'whoosh.wav',
      durationSec: 0.65,
      peakOffsetSec: 0.32,
      args: ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.65:amplitude=0.75', '-af', 'bandpass=f=900:width_type=q:w=1.1,afade=t=in:st=0:d=0.30:curve=qsin,afade=t=out:st=0.32:d=0.33:curve=qsin', '-ar', '48000', '-ac', '2'],
    },
    {
      name: 'riser.wav',
      durationSec: 1.40,
      peakOffsetSec: 1.32,
      args: ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'aevalsrc=0.35*sin(2*PI*(180+760*t*t)*t)*(t/1.4):s=48000:d=1.40', '-af', 'highpass=f=120,afade=t=in:st=0:d=1.25:curve=exp,afade=t=out:st=1.32:d=0.08', '-ar', '48000', '-ac', '2'],
    },
    {
      name: 'sub-impact.wav',
      durationSec: 1.50,
      peakOffsetSec: 0.00,
      args: ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'aevalsrc=0.75*sin(2*PI*(92*exp(-2.8*t)+32)*t)*exp(-2.4*t):s=48000:d=1.50', '-af', 'lowpass=f=240,afade=t=in:st=0:d=0.005,afade=t=out:st=1.1:d=0.40', '-ar', '48000', '-ac', '2'],
    },
  ];

  const generated = [];
  for (const r of recipes) {
    const outPath = path.join(dest, r.name);
    execFileSync(ffmpegBin, [...r.args, outPath], { stdio: 'ignore' });
    generated.push({
      file: outPath,
      name: r.name,
      durationSec: r.durationSec,
      peakOffsetSec: r.peakOffsetSec,
      sizeBytes: fs.statSync(outPath).size,
      license: 'CC0 (Locally Synthesized via FFmpeg lavfi)',
    });
  }

  return { outDir: dest, count: generated.length, files: generated };
}

export function validateTimelineFile(filePath) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
  const content = fs.readFileSync(abs, 'utf8');
  const findings = [];

  if (abs.endsWith('.json')) {
    const data = JSON.parse(content);
    const acts = Array.isArray(data.acts) ? data.acts : [];
    let prevEnd = 0;
    for (const act of acts) {
      const start = Number(act.startSec ?? act.start ?? 0);
      const dur = Number(act.durationSec ?? act.duration ?? 0);
      if (dur <= 0) findings.push({ severity: 'ERROR', rule: 'TIMING', message: `Act "${act.id || act.title}" has non-positive duration ${dur}` });
      if (start < prevEnd - 0.01) {
        findings.push({ severity: 'WARN', rule: 'OVERLAP', message: `Act "${act.id || act.title}" starts at ${start}s before previous act ended at ${prevEnd}s` });
      }
      prevEnd = start + dur;
    }
    return { file: abs, type: 'storyboard-json', verdict: findings.some((f) => f.severity === 'ERROR') ? 'FAIL' : findings.length ? 'PASS_WITH_WARNINGS' : 'PASS', findings };
  }

  // HTML / HyperFrames composition static audit
  if (/\bMath\.random\s*\(|\bDate\.now\s*\(|\brequestAnimationFrame\s*\(|\bsetInterval\s*\(/.test(content)) {
    findings.push({ severity: 'ERROR', rule: 'DETERMINISTIC_MOTION', message: 'Non-deterministic call (Math.random / Date.now / requestAnimationFrame / setInterval) found inside composition.' });
  }
  if (!content.includes('window.__timelines')) {
    findings.push({ severity: 'ERROR', rule: 'TIMELINE_CONTRACT', message: 'Missing window.__timelines registration for seekable rendering.' });
  }
  if (/gsap\.(to|from|fromTo)\(\s*['"]#?clip-?[^'"]*['"]/.test(content) && !content.includes('cam-wrap')) {
    findings.push({ severity: 'WARN', rule: 'CAM_WRAP', message: 'Animating video clip directly instead of a .cam-wrap container risks Chromium compositor jitter.' });
  }

  // Detect same-lane overlapping <audio> elements
  const laneClips = new Map();
  const audioRe = /<audio\b([^>]+)>/gi;
  for (const m of content.matchAll(audioRe)) {
    const attrs = m[1];
    const id = (attrs.match(/id="([^"]+)"/) || [])[1] || 'audio';
    const start = Number((attrs.match(/data-start="([^"]+)"/) || [])[1]);
    const dur = Number((attrs.match(/data-duration="([^"]+)"/) || [])[1]);
    const lane = (attrs.match(/data-track-index="([^"]+)"/) || [])[1] || '0';
    if (Number.isFinite(start) && Number.isFinite(dur)) {
      if (!laneClips.has(lane)) laneClips.set(lane, []);
      laneClips.get(lane).push({ id, start, end: start + dur });
    }
  }
  for (const [lane, clips] of laneClips.entries()) {
    clips.sort((a, b) => a.start - b.start);
    for (let i = 1; i < clips.length; i++) {
      const prev = clips[i - 1];
      const cur = clips[i];
      if (cur.start < prev.end - 0.005) {
        findings.push({
          severity: 'ERROR',
          rule: 'AUDIO_LANE_OVERLAP',
          message: `Audio Lane ${lane} overlap: "${prev.id}" (${prev.start}s..${prev.end.toFixed(2)}s) overlaps "${cur.id}" (${cur.start}s..${cur.end.toFixed(2)}s). Move one to Lane 4.`,
        });
      }
    }
  }

  const verdict = findings.some((f) => f.severity === 'ERROR') ? 'FAIL' : findings.length ? 'PASS_WITH_WARNINGS' : 'PASS';
  return { file: abs, type: 'hyperframes-html', audioLanesAudited: laneClips.size, verdict, findings };
}

function formatSrtTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const h = String(Math.floor(msTotal / 3600000)).padStart(2, '0');
  const m = String(Math.floor((msTotal % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((msTotal % 60000) / 1000)).padStart(2, '0');
  const ms = String(msTotal % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${ms}`;
}

function formatMmSs(sec) {
  const sTotal = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(sTotal / 60)).padStart(2, '0');
  const s = String(sTotal % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function buildChaptersAndSubtitles({ chapters = [], cues = [], isReel = false, title = 'Video Master' }) {
  const maxCharsPerLine = isReel ? 26 : 42;
  const warnings = [];

  const chaptersTxtLines = chapters.map((c) => `${formatMmSs(Number(c.startSec || 0))} ${String(c.title || 'Chapter').trim()}`);
  const ffmetaLines = [';FFMETADATA1', `title=${title}`];
  for (let i = 0; i < chapters.length; i++) {
    const startMs = Math.round(Number(chapters[i].startSec || 0) * 1000);
    const endMs = Math.round(Number(chapters[i].endSec ?? (chapters[i + 1]?.startSec ?? Number(chapters[i].startSec || 0) + 60)) * 1000);
    ffmetaLines.push('[CHAPTER]', 'TIMEBASE=1/1000', `START=${startMs}`, `END=${Math.max(startMs + 1000, endMs)}`, `title=${String(chapters[i].title || 'Chapter').trim()}`);
  }

  const srtBlocks = [];
  const vttBlocks = ['WEBVTT', ''];
  cues.forEach((cue, idx) => {
    const start = Number(cue.startSec || 0);
    const end = Number(cue.endSec || start + 2.5);
    const dur = Math.max(0.1, end - start);
    const text = String(cue.text || '').trim();
    const lines = text.split('\n');
    const cps = text.replace(/\s+/g, ' ').length / dur;
    if (lines.length > 2) warnings.push(`Cue #${idx + 1} has ${lines.length} lines (max 2 recommended).`);
    if (lines.some((l) => l.length > maxCharsPerLine)) {
      warnings.push(`Cue #${idx + 1} exceeds ${maxCharsPerLine} chars/line.`);
    }
    if (cps > 17) warnings.push(`Cue #${idx + 1} reading speed is ${cps.toFixed(1)} chars/s (> 17 chars/s).`);

    const sSrt = formatSrtTime(start);
    const eSrt = formatSrtTime(end);
    srtBlocks.push(`${idx + 1}\n${sSrt} --> ${eSrt}\n${text}\n`);
    vttBlocks.push(`${sSrt.replace(',', '.')} --> ${eSrt.replace(',', '.')}\n${text}\n`);
  });

  return {
    chaptersTxt: chaptersTxtLines.join('\n') + (chaptersTxtLines.length ? '\n' : ''),
    ffmetadata: ffmetaLines.join('\n') + '\n',
    srt: srtBlocks.join('\n'),
    vtt: vttBlocks.join('\n'),
    warnings,
  };
}

function parseFraction(frac) {
  if (!frac || typeof frac !== 'string') return 0;
  const parts = frac.split('/').map(Number);
  if (parts.length === 2 && parts[1] > 0) return parts[0] / parts[1];
  return Number(frac) || 0;
}

export function probeMediaFile({ filePath, ffprobeBin = 'ffprobe' }) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) throw new Error(`Input file not found: ${abs}`);
  const raw = execFileSync(ffprobeBin, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', abs], { encoding: 'utf8' });
  const probe = JSON.parse(raw);
  const vStream = (probe.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (probe.streams || []).find((s) => s.codec_type === 'audio');
  return {
    file: abs,
    sizeBytes: fs.statSync(abs).size,
    durationSec: Number(Number(probe.format?.duration || vStream?.duration || aStream?.duration || 0).toFixed(2)),
    bitrateKbps: probe.format?.bit_rate ? Math.round(Number(probe.format.bit_rate) / 1000) : null,
    video: vStream
      ? {
          codec: vStream.codec_name,
          profile: vStream.profile,
          pixFmt: vStream.pix_fmt,
          width: vStream.width,
          height: vStream.height,
          rFps: Number(parseFraction(vStream.r_frame_rate).toFixed(2)),
          avgFps: Number(parseFraction(vStream.avg_frame_rate).toFixed(2)),
        }
      : null,
    audio: aStream
      ? {
          codec: aStream.codec_name,
          sampleRate: Number(aStream.sample_rate),
          channels: aStream.channels,
          durationSec: Number(Number(aStream.duration || 0).toFixed(2)),
        }
      : null,
  };
}

export function runVideoQc({ videoPath, outDir, isReel = false, ffmpegBin = 'ffmpeg', ffprobeBin = 'ffprobe' }) {
  const abs = path.resolve(videoPath);
  const probed = probeMediaFile({ filePath: abs, ffprobeBin });
  const qcOut = path.resolve(outDir || path.join(path.dirname(abs), 'qc-out'));
  fs.mkdirSync(qcOut, { recursive: true });

  const issues = [];
  const warnings = [];
  const v = probed.video;
  const a = probed.audio;

  if (!v) {
    issues.push('Missing video stream.');
  } else {
    if (v.codec !== 'h264') warnings.push(`Video codec is ${v.codec} (recommended: h264).`);
    if (v.pixFmt !== 'yuv420p') issues.push(`Pixel format is ${v.pixFmt}; MUST be yuv420p for iOS/Safari/QuickTime.`);
    if (v.rFps > 0 && v.avgFps > 0 && Math.abs(v.rFps - v.avgFps) > 0.5) {
      warnings.push(`Variable frame rate detected (r=${v.rFps}, avg=${v.avgFps}); normalize to CFR.`);
    }
    if (isReel && (v.width !== 1080 || v.height !== 1920)) {
      warnings.push(`Reel resolution is ${v.width}x${v.height} (expected native 1080x1920).`);
    }
  }

  let loudness = null;
  let silenceSegments = [];
  if (!a) {
    warnings.push('No audio stream detected.');
  } else {
    if (a.sampleRate !== 48000) warnings.push(`Audio sample rate is ${a.sampleRate} Hz (recommended: 48000 Hz).`);
    if (a.durationSec > 0 && Math.abs(probed.durationSec - a.durationSec) > 0.35) {
      warnings.push(`A/V drift detected: container=${probed.durationSec}s vs audio=${a.durationSec}s.`);
    }
    const targetI = isReel ? -14 : -16;
    const targetTp = isReel ? -1.0 : -1.5;
    const loudRes = spawnSync(
      ffmpegBin,
      ['-hide_banner', '-i', abs, '-af', `loudnorm=I=${targetI}:TP=${targetTp}:LRA=11:print_format=json`, '-vn', '-f', 'null', '-'],
      { encoding: 'utf8', shell: false }
    );
    const loudMatch = `${loudRes.stdout || ''}\n${loudRes.stderr || ''}`.match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
    if (loudMatch) {
      loudness = JSON.parse(loudMatch[0]);
      const inputI = Number(loudness.input_i);
      const inputTp = Number(loudness.input_tp);
      if (Number.isFinite(inputTp) && inputTp > -0.8) issues.push(`True Peak ${inputTp} dBTP exceeds -0.8 dBTP clipping ceiling.`);
      if (Number.isFinite(inputI) && Math.abs(inputI - targetI) > 3.0) {
        warnings.push(`Integrated loudness ${inputI} LUFS deviates > 3 LU from ${targetI} LUFS target.`);
      }
    }

    const silRes = spawnSync(
      ffmpegBin,
      ['-hide_banner', '-i', abs, '-af', 'silencedetect=noise=-50dB:d=4.0', '-vn', '-f', 'null', '-'],
      { encoding: 'utf8', shell: false }
    );
    for (const m of String(silRes.stderr || '').matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)) {
      silenceSegments.push({ endSec: Number(m[1]), durationSec: Number(m[2]) });
    }
    if (silenceSegments.length > 0) warnings.push(`Detected ${silenceSegments.length} prolonged dead-air silence(s) >= 4.0s.`);
  }

  const blackRes = spawnSync(
    ffmpegBin,
    ['-hide_banner', '-i', abs, '-vf', 'blackdetect=d=1.5:pix_th=0.08', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', shell: false }
  );
  const blackSegments = [];
  for (const m of String(blackRes.stderr || '').matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)) {
    blackSegments.push({ startSec: Number(m[1]), endSec: Number(m[2]), durationSec: Number(m[3]) });
  }
  if (blackSegments.length > 0) warnings.push(`Detected ${blackSegments.length} sustained black segment(s) >= 1.5s.`);

  const contactSheetPath = path.join(qcOut, 'contact-sheet.jpg');
  const fpsExpr = probed.durationSec > 0 ? (12 / probed.durationSec).toFixed(6) : '1';
  const tileWidth = isReel ? 270 : 480;
  execFileSync(
    ffmpegBin,
    ['-y', '-v', 'error', '-i', abs, '-vf', `fps=${fpsExpr},scale=${tileWidth}:-1,tile=4x3:padding=6:margin=8:color=#0f172a`, '-frames:v', '1', '-q:v', '2', contactSheetPath],
    { stdio: 'ignore' }
  );

  const verdict = issues.length > 0 ? 'FAIL' : warnings.length > 0 ? 'PASS_WITH_WARNINGS' : 'PASS';
  const report = {
    verdict,
    file: abs,
    sizeBytes: probed.sizeBytes,
    durationSec: probed.durationSec,
    video: v,
    audio: a ? { ...a, loudness } : null,
    blackSegments,
    silenceSegments,
    contactSheetPath,
    issues,
    warnings,
  };
  const reportPath = path.join(qcOut, 'qc-report.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return { ...report, reportPath };
}

export function scaffoldVideoProject({ targetDir, preset = 'dual' }) {
  const mode = String(preset).toLowerCase();
  if (!['dual', 'promo', 'course', 'reel', 'podcast'].includes(mode)) {
    throw new Error(`Invalid preset "${preset}". Choose dual, promo, course, reel, or podcast.`);
  }
  const dest = path.resolve(targetDir);
  const dirs = [
    dest,
    path.join(dest, 'assets', 'audio'),
    path.join(dest, 'captures', 'raw'),
    path.join(dest, 'captions'),
    path.join(dest, 'compositions'),
    path.join(dest, 'dist'),
    path.join(dest, 'qc'),
  ];
  if (mode === 'dual' || mode === 'reel') dirs.push(path.join(dest, 'compositions-reel'));
  for (const d of dirs) fs.mkdirSync(d, { recursive: true });

  const tplDir = path.join(PLUGIN_ROOT, 'templates');
  const storyboardFile =
    mode === 'course' ? 'course-curriculum.json' : mode === 'podcast' ? 'podcast-storyboard.json' : 'storyboard-dual.json';
  fs.copyFileSync(path.join(tplDir, storyboardFile), path.join(dest, storyboardFile));
  fs.copyFileSync(path.join(tplDir, 'audio-dsp-presets.json'), path.join(dest, 'audio-dsp-presets.json'));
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
    <div id="badge" class="badge">VIDEO EDITOR SKILL · ${mode.toUpperCase()}</div>
    <h1 id="headline">Ship Studio-Grade Videos & Courses</h1>
    <p id="subcopy">Screen capture, transitions, VFX, vocal DSP, BGM ducking & automated QC.</p>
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
  return {
    scaffolded: true,
    preset: mode,
    destination: dest,
    files: [storyboardFile, 'audio-dsp-presets.json', 'AUDIO-CREDITS.md', 'chapters.txt', 'compositions/hook.html'],
  };
}
