export const COLORS = ['yellow', 'green', 'blue', 'pink'] as const;
export type Color = (typeof COLORS)[number];

/** Enough information to find a passage again after the document is edited. */
export interface Anchor {
  text: string;
  before: string;
  after: string;
  /** Character offset in the rendered text when saved. Only a hint. */
  start: number;
}

export interface Highlight extends Anchor {
  id: string;
  color: Color;
  createdAt: string;
}

export type Change =
  | { op: 'add'; highlight: Highlight }
  | { op: 'color'; id: string; color: Color }
  | { op: 'anchor'; id: string; anchor: Anchor }
  | { op: 'remove'; id: string };

export type ToExtension =
  | { type: 'ready' }
  | { type: 'change'; changes: Change[] }
  | { type: 'openLink'; href: string };

export type ToWebview =
  | { type: 'document'; path: string; html: string; baseUri: string; clean: boolean; highlights: Highlight[] }
  | { type: 'highlights'; highlights: Highlight[] }
  | { type: 'saved' }
  | { type: 'command'; name: 'highlight' | 'remove' }
  | { type: 'error'; message: string };
