#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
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

// 1. Validate all 8 cross-IDE JSON manifests & SemVer parity
const pluginJson = readJson('plugin.json');
const pkgJson = readJson('package.json');
const catalogJson = readJson('skills-catalog.json');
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

// Validate plugin.json allowed top-level fields (strict Antigravity loader contract)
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

// Validate bundles reference real skills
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

// 4. Validate required docs, rules, templates, and README links
const requiredFiles = [
  'rules/AGENTS.md',
  'AGENTS.md',
  'GEMINI.md',
  'LICENSE',
  'README.md',
  'CHANGELOG.md',
  'index.js',
  'bin/video-editor-skill.mjs',
  'templates/storyboard-dual.json',
  'templates/course-curriculum.json',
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
    if (!readme.includes(`skills/${skill}/SKILL.md`)) {
      fail(`README.md must link to skills/${skill}/SKILL.md`);
    }
  }
  for (const agent of diskAgents) {
    if (!readme.includes(`agents/${agent}.md`)) {
      fail(`README.md must link to agents/${agent}.md`);
    }
  }
  if (!readme.includes('docs/architecture/complete-video-production-workflow.md')) {
    fail('README.md must link to docs/architecture/complete-video-production-workflow.md');
  }
  const linkRe = /\]\(((?!https?:\/\/|mailto:|#)[^)\s]+)\)/g;
  for (const m of readme.matchAll(linkRe)) {
    const target = m[1].split('#')[0];
    if (!target) continue;
    relativeLinksChecked++;
    if (!fs.existsSync(path.resolve(ROOT, target))) {
      fail(`Broken relative link in README.md: ${m[1]}`);
    }
  }
}

// Check CHANGELOG contains current version section
if (fs.existsSync(path.join(ROOT, 'CHANGELOG.md'))) {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  if (!changelog.includes(`## [${version}]`)) {
    fail(`CHANGELOG.md is missing section "## [${version}]"`);
  }
}

// 5. Validate GitHub Actions workflows pin actions to 40-char SHAs
const wfDir = path.join(ROOT, '.github', 'workflows');
if (fs.existsSync(wfDir)) {
  for (const file of fs.readdirSync(wfDir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))) {
    const content = fs.readFileSync(path.join(wfDir, file), 'utf8');
    for (const m of content.matchAll(/uses:\s*([^\s#]+)/g)) {
      const ref = m[1];
      if (!/@[0-9a-f]{40}$/.test(ref)) {
        fail(`.github/workflows/${file}: action "${ref}" must be pinned to a full 40-char commit SHA`);
      }
    }
  }
}

// 6. CLI Smoke Tests (list, pacing, scaffold, install)
const cliPath = path.join(ROOT, 'bin', 'video-editor-skill.mjs');
const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'video-editor-skill-test-'));
try {
  const listOut = JSON.parse(execFileSync(process.execPath, [cliPath, 'list', '--json'], { encoding: 'utf8' }));
  if (listOut.skills?.length !== diskSkills.length) fail('CLI list --json skill count mismatch');

  const paceOut = JSON.parse(
    execFileSync(
      process.execPath,
      [cliPath, 'pacing', '--lines', '62', '--line-height', '27', '--viewport', '760', '--speed', '125', '--json'],
      { encoding: 'utf8' }
    )
  );
  if (paceOut.readabilityGrade !== 'OPTIMAL' || paceOut.scrollDistancePx !== 914) {
    fail(`CLI pacing calculation unexpected: ${JSON.stringify(paceOut)}`);
  }

  const dualDir = path.join(tmpBase, 'dual-demo');
  execFileSync(process.execPath, [cliPath, 'scaffold', dualDir, '--preset', 'dual', '--json'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(dualDir, 'storyboard-dual.json')) || !fs.existsSync(path.join(dualDir, 'compositions-reel'))) {
    fail('CLI scaffold --preset dual did not create expected files');
  }

  const courseDir = path.join(tmpBase, 'course-demo');
  execFileSync(process.execPath, [cliPath, 'scaffold', courseDir, '--preset', 'course', '--json'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(courseDir, 'course-curriculum.json'))) {
    fail('CLI scaffold --preset course did not create course-curriculum.json');
  }

  const installDir = path.join(tmpBase, 'installed-skills');
  execFileSync(process.execPath, [cliPath, 'install', '--target', installDir, '--bundle', 'course'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(installDir, 'course-and-tutorial-production', 'SKILL.md'))) {
    fail('CLI install --bundle course did not copy course skill');
  }
} catch (err) {
  fail(`CLI smoke test failed: ${err.message}`);
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}

if (errors.length > 0) {
  console.error(`Validation FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log(
  `Validation PASSED: v${version} · ${diskSkills.length} skills · ${diskAgents.length} agents · 8 manifests · ${relativeLinksChecked} README links · CLI smoke tests OK`
);
