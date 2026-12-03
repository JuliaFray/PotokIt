import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import { DB, ID } from '~/config/appwrite.ts';
import { effectiveWorkspaceRole } from '~/composables/workspace/useWorkspacePermissions.ts';
import { type Workspace, WorkspaceRole } from '~/types/workspace.types.ts';
import { COLLECTION_WORKSPACE_ID, DB_ID } from '~~/app.constants.ts';

const STORAGE_KEY = 'potokit.workspaces.v1';

export const useWorkspaces = () => {
  const workspaces = useState<Workspace[]>('workspaces', (): Workspace[] => []);
  const hydrated = useState('workspaces-hydrated', () => false);
  const queryClient = useQueryClient();
  const authStore = useAuthStore();

  const workspaceQuery = useQuery({
    queryKey: ['workspace', authStore.user.$id],
    queryFn: () => DB.listDocuments(DB_ID, COLLECTION_WORKSPACE_ID, [
      Query.or([
        Query.equal('userOwner', authStore.user.$id),
        Query.contains('members', [authStore.user.$id]),
      ]),
    ]),
    enabled: !!authStore.user.$id,
    select: (data) => (data.documents ?? []) as unknown as Workspace[],
  });

  const createWorkspaceMutation = useMutation({
    mutationFn: (workspace: Workspace) =>
      DB.createDocument(DB_ID, COLLECTION_WORKSPACE_ID, ID.unique(), workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });
  const updateWorkspaceMutation = useMutation({
    mutationFn: (workspace: Workspace) =>
      DB.updateDocument(DB_ID, COLLECTION_WORKSPACE_ID, workspace.$id!, workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });
  const deleteWorkspaceMutation = useMutation({
    mutationFn: (id: string) => DB.deleteDocument(DB_ID, COLLECTION_WORKSPACE_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });

  const persist = () => {
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces.value));
  };

  watch(workspaceQuery.data, (items) => {
    if (!items) return;
    workspaces.value = items;
    hydrated.value = true;
  }, { immediate: true });

  const requireOwner = (id?: string) => {
    const workspace = workspaces.value.find((item) => item.$id === id);
    const role = effectiveWorkspaceRole(workspace, authStore.user.$id);
    if (!workspace || ![WorkspaceRole.OWNER, WorkspaceRole.ADMIN].includes(role!)) {
      throw new Error('Недостаточно прав для управления рабочим пространством.');
    }
    return workspace;
  };

  const createWorkspace = async (name: string): Promise<Workspace> => {
    const cleanName = name.trim();
    if (!cleanName || !authStore.user.$id) throw new Error('Войдите и укажите название рабочего пространства.');
    const workspace: Workspace = {
      name: cleanName,
      slug: createSlug(cleanName, workspaces.value.map((item) => item.slug), 'workspace'),
      userOwner: authStore.user.$id,
      boards: [],
      role: WorkspaceRole.OWNER,
      members: [],
      memberRoles: '{}',
    };
    const response = await createWorkspaceMutation.mutateAsync(workspace);
    workspace.$id = response.$id;
    workspaces.value = [workspace, ...workspaces.value];
    persist();
    return workspace;
  };

  const updateWorkspace = async (name: string, id?: string) => {
    const workspace = requireOwner(id);
    const cleanName = name.trim();
    if (!cleanName) throw new Error('Укажите название рабочего пространства.');
    const updated = { ...workspace, name: cleanName };
    await updateWorkspaceMutation.mutateAsync(updated);
    workspaces.value = workspaces.value.map((item) => item.$id === id ? updated : item);
    persist();
  };

  const setWorkspaceMember = async (workspaceId: string, userId: string, role?: WorkspaceRole) => {
    const workspace = requireOwner(workspaceId);
    const cleanUserId = userId.trim();
    if (!cleanUserId || cleanUserId === workspace.userOwner) throw new Error('Укажите корректный ID участника.');
    const members = new Set(workspace.members ?? []);
    const roles = (() => {
      try { return JSON.parse(workspace.memberRoles ?? '{}') as Record<string, WorkspaceRole>; }
      catch { return {}; }
    })();
    if (role) {
      members.add(cleanUserId);
      roles[cleanUserId] = role;
    } else {
      members.delete(cleanUserId);
      delete roles[cleanUserId];
    }
    const updated = { ...workspace, members: [...members], memberRoles: JSON.stringify(roles) };
    await updateWorkspaceMutation.mutateAsync(updated);
    workspaces.value = workspaces.value.map((item) => item.$id === workspaceId ? updated : item);
    persist();
  };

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
