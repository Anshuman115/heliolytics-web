/**
 * Height of the dashboard frame from 768px up: the viewport minus the nav and the reveal's resting offset,
 * so the whole frame fits on screen once it has settled. The panel body scrolls inside it.
 * Shared by the replica and its fallback so the swap does not move the page.
 */
export const FRAME_HEIGHT = 'md:h-[clamp(600px,calc(100svh-7rem),960px)]';
