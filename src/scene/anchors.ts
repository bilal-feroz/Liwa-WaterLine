/**
 * Labels are ordinary DOM elements laid over the canvas. Each registers under
 * an id, and a matching <Anchor> inside the scene moves it to the projected
 * position of a point in 3D every frame.
 */
const elements = new Map<string, HTMLElement>();

export type AnchorId = 'slab' | 'water' | 'plan' | 'figure' | 'pump' | 'palm';

export function registerLabel(id: AnchorId, element: HTMLElement | null): void {
  if (element) elements.set(id, element);
  else elements.delete(id);
}

export function labelElement(id: AnchorId): HTMLElement | undefined {
  return elements.get(id);
}
