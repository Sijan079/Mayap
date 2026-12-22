// Modules that are hidden for now. A hidden module keeps its code and its data; every route is refused.
// Captions is hidden for the Mayap UI check (docs/changes/20261222-mayap-ui-check.md). Turn it back on here.
export const CAPTIONS_ENABLED = false;

const CAPTION_PATHS = [
  /^\/captions(\/|$)/,
  /^\/api\/captions(\/|$)/,
  /^\/api\/caption-sessions(\/|$)/,
  /^\/api\/caption-link(\/|$)/,
  /^\/api\/workspaces\/[^/]+\/(captions|caption-sessions|caption-link)(\/|$)/,
];

export function isHiddenModulePath(pathname: string, captionsEnabled: boolean = CAPTIONS_ENABLED) {
  return !captionsEnabled && CAPTION_PATHS.some((pattern) => pattern.test(pathname));
}
