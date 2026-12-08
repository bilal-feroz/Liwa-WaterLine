/**
 * Whether this device can draw the 3D scene. three.js needs WebGL 2; old
 * phones, locked-down kiosks and some remote desktops do not have it.
 */
export function webglAvailable(doc: Pick<Document, 'createElement'> = document): boolean {
  try {
    const canvas = doc.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    // Hand the probe context back rather than leaving it for the collector.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** `?view=flat` forces the flat tank, for a projector laptop that struggles with 3D. */
export function flatViewRequested(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('view') === 'flat';
}
