import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '..', '..');

export function loadCatalog() {
  return JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'skills-catalog.json'), 'utf8'));
}

export async function VideoEditorSkillPlugin() {
  const catalog = loadCatalog();
  return {
    name: catalog.name,
    version: catalog.version,
    skillsDir: path.join(PLUGIN_ROOT, 'skills'),
    agentsDir: path.join(PLUGIN_ROOT, 'agents'),
    rulesFile: path.join(PLUGIN_ROOT, 'rules', 'AGENTS.md'),
    catalog,
  };
}

export const setup = VideoEditorSkillPlugin;
export default VideoEditorSkillPlugin;
