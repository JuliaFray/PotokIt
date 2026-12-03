import type { Board } from './workspace.types';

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

export interface WorkspaceMember {
  userId: string;
  role: WorkspaceRole;
}

export interface Workspace {
  $id?: string;
  name: string;
  slug: string;
  userOwner: string;
  boards: Board[];
  /** Role value retained for legacy workspace documents; effective roles come from owner/memberRoles. */
  role: WorkspaceRole;
  /** Appwrite string-array attribute containing user IDs granted access to this workspace. */
  members?: string[];
  /** JSON-encoded { userId: role } map (Appwrite string attribute). */
  memberRoles?: string;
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
