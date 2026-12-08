import { Component, type ReactNode } from 'react';

interface SceneBoundaryProps {
  /** Shown instead of the scene if it cannot load or cannot draw. */
  fallback: ReactNode;
  /** Lets the stage drop controls that only make sense in 3D. */
  onFail?: () => void;
  children: ReactNode;
}

/**
 * Catches a 3D scene that fails: the chunk did not download (the venue's
 * network dropped) or the graphics context was refused. The stage carries on
 * with the flat tank, so the dial still has something to move.
 */
export class SceneBoundary extends Component<SceneBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn('The 3D scene is unavailable. Showing the flat tank instead.', error);
    this.props.onFail?.();
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
