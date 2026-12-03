import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import type { Workspace, WorkspaceMember } from '~/types/workspace.types.ts';
import { WorkspaceRole } from '~/types/workspace.types.ts';

export type WorkspacePermission =
  | 'read_workspace'
  | 'edit_workspace'
  | 'create_workspace'
  | 'read_board'
  | 'create_board'
  | 'edit_board'
  | 'delete_board'
  | 'read_card'
  | 'create_card'
  | 'edit_card'
  | 'delete_card'
  | 'manage_members';

function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('en-US');
}

function parseRoles(value?: string): Record<string, WorkspaceRole> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, WorkspaceRole>;
  } catch {
    return {};
  }
}

export function workspaceMemberList(workspace: Workspace): WorkspaceMember[] {
  const roles = parseRoles(workspace.memberRoles);
  return (workspace.members ?? []).map((email) => ({
    email,
    role: roles[normalizeEmail(email)] ?? WorkspaceRole.VIEWER,
  }));
}

export function effectiveWorkspaceRole(
  workspace: Workspace | undefined,
  userEmail: string,
): WorkspaceRole | undefined {
  const email = normalizeEmail(userEmail);
  if (!workspace || !email) return undefined;
  if (normalizeEmail(workspace.userOwner) === email) return WorkspaceRole.OWNER;
  const members = (workspace.members ?? []).map(normalizeEmail);
  if (!members.includes(email)) return undefined;
  return parseRoles(workspace.memberRoles)[email] ?? WorkspaceRole.VIEWER;
}

const rolePermissions: Record<WorkspaceRole, readonly WorkspacePermission[]> = {
  [WorkspaceRole.OWNER]: [
    'read_workspace', 'edit_workspace', 'create_workspace', 'read_board', 'create_board',
    'edit_board', 'delete_board', 'read_card', 'create_card', 'edit_card', 'delete_card',
    'manage_members',
  ],
  [WorkspaceRole.ADMIN]: [
    'read_workspace', 'edit_workspace', 'create_workspace', 'read_board', 'create_board',
    'edit_board', 'delete_board', 'read_card', 'create_card', 'edit_card', 'delete_card',
    'manage_members',
  ],
  [WorkspaceRole.MEMBER]: [
    'read_workspace', 'read_board', 'read_card', 'create_card', 'edit_card',
  ],
  [WorkspaceRole.VIEWER]: ['read_workspace', 'read_board', 'read_card'],
};

export function useWorkspacePermissions(workspace: MaybeRefOrGetter<Workspace | undefined>) {
  const authStore = useAuthStore();
  const role = computed(() => effectiveWorkspaceRole(toValue(workspace), authStore.user.email));
  const can = (permission: WorkspacePermission) => {
    if (permission === 'create_workspace') return Boolean(authStore.user.email);
    return Boolean(role.value && rolePermissions[role.value].includes(permission));
  };
  return { role, can };
}
