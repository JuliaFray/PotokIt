import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import { DB, ID } from '~/config/appwrite.ts';
import { type Workspace, WorkspaceRole } from '~/types/workspace.types.ts';
import { COLLECTION_WORKSPACE_ID, DB_ID } from '~~/app.constants.ts';

const STORAGE_KEY = 'potokit.workspaces.v1';

export const useWorkspaces = () => {
  const workspaces = useState<Workspace[]>('workspaces', (): Workspace[] => []);
  const hydrated = useState('workspaces-hydrated', () => false);

  const queryClient = useQueryClient();
  const authStore = useAuthStore();

  const workspaceQuery = useQuery({
    queryKey: ['workspace'],
    queryFn: () =>
      DB.listDocuments(DB_ID, COLLECTION_WORKSPACE_ID, [
        Query.equal('userOwner', authStore.user.$id),
      ]),
    enabled: !!authStore.user.$id,
    select: (data) => (data.documents ?? []) as unknown as Workspace[],
  });

  const createWorkspaceMutation = useMutation({
    mutationKey: ['createWorkspace'],
    mutationFn: (workspace: Workspace) =>
      DB.createDocument(DB_ID, COLLECTION_WORKSPACE_ID, ID.unique(), workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });

  const updateWorkspaceMutation = useMutation({
    mutationKey: ['createWorkspace'],
    mutationFn: (workspace: Workspace) =>
      DB.updateDocument(DB_ID, COLLECTION_WORKSPACE_ID, workspace.$id!, workspace),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });

  const deleteWorkspaceMutation = useMutation({
    mutationKey: ['createWorkspace'],
    mutationFn: (id: string) => DB.deleteDocument(DB_ID, COLLECTION_WORKSPACE_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace'] }),
  });

  const persist = () => {
    if (import.meta.client) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces.value));
    }
  };

  watch(
    workspaceQuery.data,
    (items) => {
      if (!items) {
        return;
      }
      workspaces.value = items;
      hydrated.value = true;
    },
    { immediate: true },
  );

  const createWorkspace = async (name: string): Promise<Workspace> => {
    const cleanName = name.trim();
    if (!cleanName) {
      throw new Error('Укажите название рабочего пространства.');
    }

    const workspace: Workspace = {
      name: cleanName,
      slug: createSlug(
        cleanName,
        workspaces.value.map((ws) => ws.slug),
        'workspace',
      ),
      userOwner: authStore.user.$id,
      boards: [],
      role: WorkspaceRole.ADMIN,
    };

    const res = await createWorkspaceMutation.mutateAsync(workspace);
    workspace.$id = res.$id;
    workspaces.value = [workspace, ...workspaces.value];
    persist();

    return workspace;
  };

  const updateWorkspace = async (name: string, id?: string) => {
    const cleanName = name.trim();
    if (!cleanName || !id) {
      throw new Error('Укажите название рабочего пространства.');
    }

    const index = workspaces.value.findIndex((workspace) => workspace.$id === id);
    if (index === -1) {
      throw new Error('Рабочее пространство не найдено.');
    }
    const workspace = workspaces.value.find((ws) => ws.$id === id);
    if (workspace) {
      workspace.name = cleanName;
      await updateWorkspaceMutation.mutateAsync({
        ...workspace,
        name: cleanName,
      });
    }

    persist();
  };

  const deleteWorkspace = async (id?: string) => {
    const exists = workspaces.value.some((workspace) => workspace.$id === id);
    if (!exists || !id) {
      return false;
    }
    await deleteWorkspaceMutation.mutateAsync(id);
    workspaces.value = workspaces.value.filter((workspace) => workspace.$id !== id);
    persist();
    return true;
  };

  return { workspaces, hydrated, createWorkspace, updateWorkspace, deleteWorkspace };
};
