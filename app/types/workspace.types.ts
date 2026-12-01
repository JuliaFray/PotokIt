import type { BoardColumn } from './board.types';

export enum BoardColor {
  VIOLET = 'violet',
  SKY = 'sky',
  EMERALD = 'emerald',
  AMBER = 'amber',
  ROSE = 'rose',
}

export enum WorkspaceRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
  VIEWER = 'viewer',
}

export interface Workspace {
  $id?: string;
  name: string;
  slug: string;
  userOwner: string;
  boards: Board[];
  role: WorkspaceRole;
}

export interface Board {
  $id?: string;
  workspace: string;
  name: string;
  slug: string;
  description?: string;
  color: BoardColor;
  cardsCount?: number;
  $updatedAt?: string;
  columns: BoardColumn[];
}
