import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import { effectiveWorkspaceRole } from '~/composables/workspace/useWorkspacePermissions.ts';
import { DB, ID } from '~/config/appwrite.ts';
import { type Workspace, WorkspaceRole } from '~/types/workspace.types.ts';
import { COLLECTION_WORKSPACE_ID, DB_ID } from '~~/app.constants.ts';

const STORAGE_KEY = 'potokit.workspaces.v1';

/** Normalizes an email before storing or comparing workspace membership. */
function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('en-US');
}

/** Provides workspace queries and permission-checked create, update, membership, and delete actions. */
export const useWorkspaces = () => {
  const workspaces = useState<Workspace[]>('workspaces', (): Workspace[] => []);
  const hydrated = useState('workspaces-hydrated', () => false);
  const queryClient = useQueryClient();
  const authStore = useAuthStore();
  const userEmail = computed(() => normalizeEmail(authStore.user.email));

  const workspaceQuery = useQuery({
    queryKey: ['workspace', userEmail],
    queryFn: () => DB.listDocuments(DB_ID, COLLECTION_WORKSPACE_ID, [
      Query.or([Query.equal('userOwner', userEmail.value), Query.contains('members', [userEmail.value])]),
    ]),
    enabled: computed(() => !!userEmail.value),
    select: (data) => (data.documents ?? []) as unknown as Workspace[],
  });

  const createWorkspaceMutation = useMutation({
    mutationFn: (workspace: Workspace) => DB.createDocument(DB_ID, COLLECTION_WORKSPACE_ID, ID.unique(), workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });
  const updateWorkspaceMutation = useMutation({
    mutationFn: (workspace: Workspace) => DB.updateDocument(DB_ID, COLLECTION_WORKSPACE_ID, workspace.$id!, workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });
  const deleteWorkspaceMutation = useMutation({
    mutationFn: (id: string) => DB.deleteDocument(DB_ID, COLLECTION_WORKSPACE_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });

  /** Persists the latest workspace list in browser storage for local continuity. */
  const persist = () => {
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces.value));
  };

  watch(workspaceQuery.data, (items) => {
    if (!items) return;
    workspaces.value = items;
    hydrated.value = true;
  }, { immediate: true });

  /** Finds a workspace and rejects actions unless the current user is an owner or admin. */
  const requireOwner = (id?: string) => {
    const workspace = workspaces.value.find((item) => item.$id === id);
    const role = effectiveWorkspaceRole(workspace, userEmail.value);
    if (!workspace || ![WorkspaceRole.OWNER, WorkspaceRole.ADMIN].includes(role!)) {
      throw new Error('Недостаточно прав для управления рабочим пространством.');
    }
    return workspace;
  };

  /** Creates a workspace owned by the signed-in user and adds it to the local workspace list. */
  const createWorkspace = async (name: string): Promise<Workspace> => {
    const cleanName = name.trim();
    if (!cleanName || !userEmail.value) throw new Error('Войдите и укажите название рабочего пространства.');
    const workspace: Workspace = {
      name: cleanName,
      slug: createSlug(cleanName, workspaces.value.map((item) => item.slug)),
      userOwner: userEmail.value,
      boards: [], role: WorkspaceRole.OWNER, members: [], memberRoles: '{}',
    };
    const response = await createWorkspaceMutation.mutateAsync(workspace);
    workspace.$id = response.$id;
    workspaces.value = [workspace, ...workspaces.value];
    persist();
    return workspace;
  };

  /** Changes a workspace name after validating the user's management permission. */
  const updateWorkspace = async (name: string, id?: string) => {
    const workspace = requireOwner(id);
    const cleanName = name.trim();
    if (!cleanName) throw new Error('Укажите название рабочего пространства.');
    const updated = { ...workspace, name: cleanName };
    await updateWorkspaceMutation.mutateAsync(updated);
    workspaces.value = workspaces.value.map((item) => (item.$id === id ? updated : item));
    persist();
  };

  /** Adds a member with a role or removes the member and role when role is omitted. */
  const setWorkspaceMember = async (workspaceId: string, email: string, role?: WorkspaceRole) => {
    const workspace = requireOwner(workspaceId);
    const cleanEmail = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail === normalizeEmail(workspace.userOwner)) {
      throw new Error('Укажите корректный email участника, отличный от email владельца.');
    }
    const members = new Set((workspace.members ?? []).map(normalizeEmail));
    const roles = (() => {
      try { return JSON.parse(workspace.memberRoles ?? '{}') as Record<string, WorkspaceRole>; }
      catch { return {}; }
    })();
    if (role) { members.add(cleanEmail); roles[cleanEmail] = role; }
    else { members.delete(cleanEmail); delete roles[cleanEmail]; }
    const updated = { ...workspace, members: [...members], memberRoles: JSON.stringify(roles) };
    await updateWorkspaceMutation.mutateAsync(updated);
    workspaces.value = workspaces.value.map((item) => (item.$id === workspaceId ? updated : item));
    persist();
  };

  /** Deletes a workspace document and removes it from local state. */
  const deleteWorkspace = async (id?: string) => {
    const workspace = requireOwner(id);
    if (!workspace.$id) return false;
    await deleteWorkspaceMutation.mutateAsync(workspace.$id);
    workspaces.value = workspaces.value.filter((item) => item.$id !== workspace.$id);
    persist();
    return true;
  };

  return { workspaces, hydrated, createWorkspace, updateWorkspace, setWorkspaceMember, deleteWorkspace };
};
