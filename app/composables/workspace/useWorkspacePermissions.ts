import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { PermissionTypes, rolePermissions } from '~/types/permission.types.ts';
import type { Workspace, WorkspaceMember } from '~/types/workspace.types.ts';
import { WorkspaceRole } from '~/types/workspace.types.ts';

/** Trims and lowercases an email for stable identity comparisons. */
function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('en-US');
}

/** Parses the workspace's JSON-encoded member-role map, falling back safely for invalid data. */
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

/** Builds member records with each member's explicitly assigned role or the viewer default. */
export function workspaceMemberList(workspace: Workspace): WorkspaceMember[] {
  const roles = parseRoles(workspace.memberRoles);
  return (workspace.members ?? []).map((email) => ({
    email,
    role: roles[normalizeEmail(email)] ?? WorkspaceRole.VIEWER,
  }));
}

/** Resolves the user's effective role from workspace ownership and member-role data. */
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

/** Exposes the current workspace role and a permission predicate for UI and actions. */
export function useWorkspacePermissions(workspace: MaybeRefOrGetter<Workspace | undefined>) {
  const authStore = useAuthStore();
  const role = computed(() => effectiveWorkspaceRole(toValue(workspace), authStore.user.email));
  const can = (permission: PermissionTypes) => {
    if (permission === PermissionTypes.CreateWorkSpace) return Boolean(authStore.user.email);
    return Boolean(role.value && rolePermissions[role.value].includes(permission));
  };
  return { role, can };
}
