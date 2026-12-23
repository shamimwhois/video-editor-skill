// Root entrypoint for OpenCode V1/V2 package and programmatic video studio engine imports.
export { VideoEditorSkillPlugin, loadCatalog, setup } from './.opencode/plugins/video-editor-skill.js';
export {
  SUPPORTED_XFADE_TRANSITIONS,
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
} from './lib/video-studio-engine.mjs';
export { default } from './.opencode/plugins/video-editor-skill.js';
