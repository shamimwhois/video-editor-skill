#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const errors = [];
function fail(msg) {
  errors.push(msg);
}

function readJson(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) {
    fail(`Missing JSON file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(abs, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

function parseFrontmatter(content, relPath) {
  const m = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    fail(`Missing YAML frontmatter in ${relPath}`);
    return null;
  }
  return m[1];
}

// 1. Validate all 8 cross-IDE JSON manifests + mcp_config.json & SemVer parity
const pluginJson = readJson('plugin.json');
const pkgJson = readJson('package.json');
const catalogJson = readJson('skills-catalog.json');
const mcpConfig = readJson('mcp_config.json');
const claudePlugin = readJson('.claude-plugin/plugin.json');
const claudeMarket = readJson('.claude-plugin/marketplace.json');
const cursorPlugin = readJson('.cursor-plugin/plugin.json');
const codexPlugin = readJson('.codex-plugin/plugin.json');
const geminiExt = readJson('gemini-extension.json');

const version = pluginJson?.version;
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  fail(`plugin.json version must be SemVer X.Y.Z, got: ${version}`);
}

const versionChecks = [
  ['package.json', pkgJson?.version],
  ['skills-catalog.json', catalogJson?.version],
  ['.claude-plugin/plugin.json', claudePlugin?.version],
  ['.claude-plugin/marketplace.json', claudeMarket?.plugins?.[0]?.version],
  ['.cursor-plugin/plugin.json', cursorPlugin?.version],
  ['.codex-plugin/plugin.json', codexPlugin?.version],
  ['gemini-extension.json', geminiExt?.version],
];
for (const [label, v] of versionChecks) {
  if (v !== version) fail(`Version mismatch in ${label}: expected ${version}, got ${v}`);
}

const ALLOWED_PLUGIN_KEYS = new Set([
  'name',
  'displayName',
  'version',
  'description',
  'logo',
  'author',
  'repository',
  'homepage',
  'suggestedPrompts',
  'disabled',
]);
if (pluginJson) {
  for (const k of Object.keys(pluginJson)) {
    if (!ALLOWED_PLUGIN_KEYS.has(k)) fail(`Unknown top-level field in plugin.json: ${k}`);
  }
  if (pluginJson.logo && !fs.existsSync(path.join(ROOT, pluginJson.logo))) {
    fail(`plugin.json logo path does not exist: ${pluginJson.logo}`);
  }
  if (!Array.isArray(pluginJson.suggestedPrompts) || pluginJson.suggestedPrompts.length !== 3) {
    fail('plugin.json suggestedPrompts should contain exactly 3 starter prompts');
  }
}

if (!mcpConfig?.mcpServers?.['video-editor-mcp']) {
  fail('mcp_config.json must declare mcpServers["video-editor-mcp"]');
} else {
  const entry = mcpConfig.mcpServers['video-editor-mcp'].args?.[0];
  if (!entry || !fs.existsSync(path.join(ROOT, entry))) {
    fail(`mcp_config.json server entrypoint missing: ${entry}`);
  }
}

// 2. Validate skills 1:1 with skills-catalog.json
const skillsDir = path.join(ROOT, 'skills');
const diskSkills = fs
  .readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();
const catalogSkills = (catalogJson?.skills || []).map((s) => s.name).sort();
if (JSON.stringify(diskSkills) !== JSON.stringify(catalogSkills)) {
  fail(`Skill mismatch between disk (${diskSkills.join(', ')}) and skills-catalog.json (${catalogSkills.join(', ')})`);
}

for (const skill of diskSkills) {
  const rel = `skills/${skill}/SKILL.md`;
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    fail(`Missing ${rel}`);
    continue;
  }
  const content = fs.readFileSync(abs, 'utf8');
  const fm = parseFrontmatter(content, rel);
  if (!fm) continue;
  if (!new RegExp(`^name:\\s*${skill}\\s*$`, 'm').test(fm)) {
    fail(`${rel}: frontmatter name must match folder "${skill}"`);
  }
  if (!/^description:\s*"[^"]+"\s*$/m.test(fm)) {
    fail(`${rel}: frontmatter description must be double-quoted`);
  }
  if (!/^license:\s*MIT\s*$/m.test(fm)) {
    fail(`${rel}: frontmatter license must be MIT`);
  }
  if (!new RegExp(`^\\s+version:\\s*"${version.replace(/\./g, '\\.')}"\\s*$`, 'm').test(fm)) {
    fail(`${rel}: metadata.version must match "${version}"`);
  }
}

for (const [bundleName, list] of Object.entries(catalogJson?.bundles || {})) {
  for (const s of list) {
    if (!diskSkills.includes(s)) fail(`Bundle "${bundleName}" references unknown skill "${s}"`);
  }
}

// 3. Validate agents 1:1 with skills-catalog.json
const agentsDir = path.join(ROOT, 'agents');
const diskAgents = fs
  .readdirSync(agentsDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''))
  .sort();
const catalogAgents = (catalogJson?.agents || []).map((a) => a.name).sort();
if (JSON.stringify(diskAgents) !== JSON.stringify(catalogAgents)) {
  fail(`Agent mismatch between disk (${diskAgents.join(', ')}) and skills-catalog.json (${catalogAgents.join(', ')})`);
}
for (const agent of diskAgents) {
  const rel = `agents/${agent}.md`;
  const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const fm = parseFrontmatter(content, rel);
  if (fm && !new RegExp(`^name:\\s*${agent}\\s*$`, 'm').test(fm)) {
    fail(`${rel}: frontmatter name must match "${agent}"`);
  }
}

// 4. Validate required files, README links & CHANGELOG
const requiredFiles = [
  'rules/AGENTS.md',
  'AGENTS.md',
  'GEMINI.md',
  'LICENSE',
  'README.md',
  'CHANGELOG.md',
  'index.js',
  'mcp_config.json',
  'lib/video-studio-engine.mjs',
  'scripts/video-editor-mcp.mjs',
  'bin/video-editor-skill.mjs',
  'templates/storyboard-dual.json',
  'templates/course-curriculum.json',
  'templates/podcast-storyboard.json',
  'templates/audio-dsp-presets.json',
  'templates/AUDIO-CREDITS.md',
  'templates/chapters.txt',
  'docs/architecture/complete-video-production-workflow.md',
];
for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(ROOT, rel))) fail(`Missing required file: ${rel}`);
}

const readmePath = path.join(ROOT, 'README.md');
let relativeLinksChecked = 0;
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, 'utf8');
  for (const skill of diskSkills) {
    if (!readme.includes(`skills/${skill}/SKILL.md`)) fail(`README.md must link to skills/${skill}/SKILL.md`);
  }
  for (const agent of diskAgents) {
    if (!readme.includes(`agents/${agent}.md`)) fail(`README.md must link to agents/${agent}.md`);
  }
  if (!readme.includes('docs/architecture/complete-video-production-workflow.md')) {
    fail('README.md must link to docs/architecture/complete-video-production-workflow.md');
  }
  const linkRe = /\]\(((?!https?:\/\/|mailto:|#)[^)\s]+)\)/g;
  for (const m of readme.matchAll(linkRe)) {
    const target = m[1].split('#')[0];
    if (!target) continue;
    relativeLinksChecked++;
    if (!fs.existsSync(path.resolve(ROOT, target))) fail(`Broken relative link in README.md: ${m[1]}`);
  }
}

if (fs.existsSync(path.join(ROOT, 'CHANGELOG.md'))) {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  if (!changelog.includes(`## [${version}]`)) fail(`CHANGELOG.md missing section "## [${version}]"`);
}

// 5. Validate GitHub Actions SHA pinning
const wfDir = path.join(ROOT, '.github', 'workflows');
if (fs.existsSync(wfDir)) {
  for (const file of fs.readdirSync(wfDir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))) {
    const content = fs.readFileSync(path.join(wfDir, file), 'utf8');
    for (const m of content.matchAll(/uses:\s*([^\s#]+)/g)) {
      if (!/@[0-9a-f]{40}$/.test(m[1])) {
        fail(`.github/workflows/${file}: action "${m[1]}" must be pinned to a 40-char SHA`);
      }
    }
  }
}

// 6. CLI Smoke Tests
const cliPath = path.join(ROOT, 'bin', 'video-editor-skill.mjs');
const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'video-editor-skill-v2-'));
let mcpToolCount = 0;
try {
  const listOut = JSON.parse(execFileSync(process.execPath, [cliPath, 'list', '--json'], { encoding: 'utf8' }));
  if (listOut.skills?.length !== diskSkills.length) fail('CLI list --json skill count mismatch');

  const paceOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'pacing', '--lines', '62', '--line-height', '27', '--viewport', '760', '--speed', '125', '--json'], { encoding: 'utf8' })
  );
  if (paceOut.readabilityGrade !== 'OPTIMAL' || paceOut.scrollDistancePx !== 914) fail('CLI pacing result mismatch');

  const beatOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'beatgrid', '--bpm', '120', '--duration', '8', '--beats-per-bar', '4', '--json'], { encoding: 'utf8' })
  );
  if (beatOut.beatIntervalSec !== 0.5 || beatOut.barIntervalSec !== 2) fail('CLI beatgrid math mismatch');

  const sfxOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'sfx-align', '--cuts', '4.5,4.7', '--preset', 'whoosh-medium', '--json'], { encoding: 'utf8' })
  );
  if (sfxOut.placements[0].lane !== 3 || sfxOut.placements[1].lane !== 4) fail('CLI sfx-align failed to separate overlapping SFX onto Lane 4');

  const trOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'transitions', '--clips', '10,12,8', '--transition', 'smoothleft', '--duration', '0.4', '--json'], { encoding: 'utf8' })
  );
  if (trOut.totalDurationSec !== 29.2 || !trOut.filterComplex.includes('xfade=transition=smoothleft')) fail('CLI transitions calculation mismatch');

  const dspOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'audio-dsp', '--mode', 'broadcast-voice', '--os', 'windows', '--json'], { encoding: 'utf8' })
  );
  if (!dspOut.filterChain.includes('afftdn') || !dspOut.bgmDuckingCommand.includes('sidechaincompress')) fail('CLI audio-dsp missing DSP/ducking filters');

  const recOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'record-plan', '--os', 'windows', '--gpu', 'nvenc', '--json'], { encoding: 'utf8' })
  );
  if (!recOut.captureCommand.includes('h264_nvenc')) fail('CLI record-plan missing GPU encoder');

  const vfxOut = JSON.parse(
    execFileSync(process.execPath, [cliPath, 'vfx', '--vfx', 'chroma-key', '--grade', 'teal-orange', '--json'], { encoding: 'utf8' })
  );
  if (!vfxOut.vfxCommand.includes('despill')) fail('CLI vfx chroma-key missing despill');

  const dualDir = path.join(tmpBase, 'dual-demo');
  execFileSync(process.execPath, [cliPath, 'scaffold', dualDir, '--preset', 'dual', '--json'], { encoding: 'utf8' });
  const tlValid = JSON.parse(execFileSync(process.execPath, [cliPath, 'validate-timeline', path.join(dualDir, 'compositions', 'hook.html'), '--json'], { encoding: 'utf8' }));
  if (tlValid.verdict !== 'PASS') fail(`CLI validate-timeline expected PASS on scaffolded hook.html, got ${tlValid.verdict}`);

  const podcastDir = path.join(tmpBase, 'podcast-demo');
  execFileSync(process.execPath, [cliPath, 'scaffold', podcastDir, '--preset', 'podcast', '--json'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(podcastDir, 'podcast-storyboard.json'))) fail('CLI scaffold --preset podcast missing podcast-storyboard.json');

  const installDir = path.join(tmpBase, 'installed-skills');
  execFileSync(process.execPath, [cliPath, 'install', '--target', installDir, '--bundle', 'audio'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(installDir, 'voice-recording-and-audio-fx', 'SKILL.md'))) fail('CLI install --bundle audio failed');

  // 7. Live JSON-RPC 2.0 MCP Server Handshake & Tool Execution Test
  const mcpEntry = path.join(ROOT, 'scripts', 'video-editor-mcp.mjs');
  const rpcInput = [
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'video_calc_pacing', arguments: { lines: 60 } } }),
    JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'video_design_transitions', arguments: { clipDurations: [8, 10], transition: 'circleopen' } } }),
    JSON.stringify({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'video_build_chapters_and_srt',
        arguments: {
          title: 'Lesson 1',
          chapters: [{ startSec: 0, title: 'Intro' }, { startSec: 30, title: 'Demo' }],
          cues: [{ startSec: 0, endSec: 3, text: 'Welcome to Video Editor Skill v2.' }],
        },
      },
    }),
  ].join('\n') + '\n';

  const mcpRun = spawnSync(process.execPath, [mcpEntry], { input: rpcInput, encoding: 'utf8', shell: false, timeout: 10000 });
  if (mcpRun.status !== 0) fail(`MCP server exited with code ${mcpRun.status}: ${mcpRun.stderr}`);
  const rpcLines = String(mcpRun.stdout || '').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  if (rpcLines.length !== 5) {
    fail(`MCP server returned ${rpcLines.length} responses, expected 5`);
  } else {
    const tools = rpcLines[1]?.result?.tools || [];
    mcpToolCount = tools.length;
    const expectedTools = catalogJson?.mcp?.tools || [];
    const advertised = tools.map((t) => t.name).sort();
    if (JSON.stringify(advertised) !== JSON.stringify([...expectedTools].sort())) {
      fail(`MCP tools mismatch: advertised [${advertised.join(', ')}] vs catalog [${expectedTools.join(', ')}]`);
    }
    const paceRpc = JSON.parse(rpcLines[2]?.result?.content?.[0]?.text || '{}');
    if (paceRpc.readabilityGrade !== 'OPTIMAL') fail('MCP video_calc_pacing failed');
    const trRpc = JSON.parse(rpcLines[3]?.result?.content?.[0]?.text || '{}');
    if (trRpc.transition !== 'circleopen') fail('MCP video_design_transitions failed');
    const srtRpc = JSON.parse(rpcLines[4]?.result?.content?.[0]?.text || '{}');
    if (!srtRpc.srt?.includes('00:00:00,000 --> 00:00:03,000') || !srtRpc.chaptersTxt?.includes('00:30 Demo')) {
      fail('MCP video_build_chapters_and_srt failed');
    }
  }
} catch (err) {
  fail(`CLI / MCP smoke test failed: ${err.message}`);
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}

if (errors.length > 0) {
  console.error(`Validation FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log(
  `Validation PASSED: v${version} · ${diskSkills.length} skills · ${diskAgents.length} agents · ${mcpToolCount} MCP tools · 8 manifests · ${relativeLinksChecked} README links · CLI & MCP JSON-RPC tests OK`
);
