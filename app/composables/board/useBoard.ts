import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import type { MaybeRefOrGetter } from 'vue';
import { computed, toValue, watch } from 'vue';
import { effectiveWorkspaceRole } from '~/composables/workspace/useWorkspacePermissions.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import { DB, ID } from '~/config/appwrite.ts';
import type { BoardPanel, CreateBoardInput } from '~/types/board.types.ts';
import type { Board } from '~/types/workspace.types.ts';
import { WorkspaceRole } from '~/types/workspace.types.ts';
import { COLLECTION_BOARD_ID, DB_ID } from '~~/app.constants.ts';

const STORAGE_KEY = 'potokit.boards.v1';
type WorkspaceBoard = Board & { workspace: string; panels?: string };
const DEFAULT_PANELS: BoardPanel[] = [{ id: 'default', name: 'Основная', position: 0, columns: [] }];

/** Decodes persisted panel JSON and supplies the legacy default panel when no valid structure exists. */
function parsePanels(value: unknown): BoardPanel[] {
  if (Array.isArray(value)) return value as BoardPanel[];
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed) && parsed.length) return parsed as BoardPanel[];
    } catch { /* Older records may not contain panel configuration. */ }
  }
  return DEFAULT_PANELS.map((panel) => ({ ...panel }));
}

/** Loads boards for a workspace and exposes authorized board and panel operations. */
export const useBoard = (workspaceId: MaybeRefOrGetter<string>) => {
  const boards = useState<Board[]>('boards', (): Board[] => []);
  const hydrated = useState('boards-hydrated', () => false);
  const queryClient = useQueryClient();
  const { workspaces } = useWorkspaces();
  const authStore = useAuthStore();
  const currentWorkspaceId = () => toValue(workspaceId);
  const boardQueryKey = computed(() => ['board', currentWorkspaceId()] as const);
  const currentWorkspace = computed(() => workspaces.value.find((item) => item.$id === currentWorkspaceId()));
  const role = computed(() => effectiveWorkspaceRole(currentWorkspace.value, authStore.user.email));

  /** Throws when the active workspace role is not permitted to perform the requested mutation. */
  const assertPermission = (allowed: WorkspaceRole[]) => {
    if (!role.value || !allowed.includes(role.value)) throw new Error('Недостаточно прав для этого действия.');
  };

  const boardQuery = useQuery({
    queryKey: boardQueryKey,
    enabled: computed(() => Boolean(currentWorkspaceId())),
    queryFn: ({ queryKey }) => {
      const selectedWorkspaceId = queryKey[1];
      if (!selectedWorkspaceId) return Promise.reject(new Error('Рабочее пространство не выбрано.'));
      return DB.listDocuments(DB_ID, COLLECTION_BOARD_ID, [Query.contains('workspace.$id', [selectedWorkspaceId])]);
    },
    select: (data) => (data.documents ?? []).map((document) => ({ ...document, id: document.$id, panels: parsePanels(document.panels) })) as unknown as Board[],
  });
  const createBoardMutation = useMutation({
    mutationFn: (board: WorkspaceBoard) => DB.createDocument(DB_ID, COLLECTION_BOARD_ID, ID.unique(), board),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });
  const updateBoardMutation = useMutation({
    mutationFn: (input: { id: string; data: Record<string, unknown> }) => DB.updateDocument(DB_ID, COLLECTION_BOARD_ID, input.id, input.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });
  const deleteBoardMutation = useMutation({
    mutationFn: (id: string) => DB.deleteDocument(DB_ID, COLLECTION_BOARD_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });

  /** Writes the current board list to browser storage. */
  const persist = () => {
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, JSON.stringify(boards.value));
  };
  watch(currentWorkspaceId, () => { boards.value = []; hydrated.value = false; }, { immediate: true });
  watch(boardQuery.data, (items) => {
    if (!items) return;
    boards.value = items;
    hydrated.value = true;
  }, { immediate: true });

  /** Creates a board with a unique slug and its initial panel configuration. */
  const createBoard = async (input: CreateBoardInput): Promise<Board> => {
    assertPermission([WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);
    const cleanName = input.name.trim();
    const workspace = currentWorkspaceId();
    if (!cleanName || !workspace) throw new Error('Укажите название доски и рабочего пространства.');
    const panels = DEFAULT_PANELS.map((panel) => ({ ...panel }));
    const board: WorkspaceBoard = {
      name: cleanName,
      slug: createSlug(cleanName, boards.value.map((item) => item.name)),
      ...(input.description?.trim() ? { description: input.description.trim() } : {}),
      workspace, color: input.color, panels: JSON.stringify(panels),
    };
    const response = await createBoardMutation.mutateAsync(board);
    const created = { ...board, panels, $id: response.$id } as unknown as Board;
    boards.value = [created, ...boards.value];
    persist();
    return created;
  };

  /** Updates board metadata after checking workspace permissions. */
  const updateBoard = async (name: string, id?: string, description?: string) => {
    assertPermission([WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);
    const cleanName = name.trim();
    if (!cleanName || !id) throw new Error('Укажите название доски.');
    const board = boards.value.find((item) => item.$id === id);
    if (!board) throw new Error('Доска не найдена в этом рабочем пространстве.');
    const updated = { ...board, name: cleanName, description: description?.trim() || undefined };
    await updateBoardMutation.mutateAsync({ id, data: updated });
    boards.value = boards.value.map((item) => (item.$id === id ? updated : item));
    persist();
  };

  /** Saves a normalized panel and column structure as JSON on its board document. */
  const updatePanels = async (id: string, panels: BoardPanel[]) => {
    assertPermission([WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);
    if (!boards.value.some((item) => item.$id === id)) throw new Error('Доска не найдена в этом рабочем пространстве.');
    const normalized = panels.map((panel, position) => ({ ...panel, position }));
    await updateBoardMutation.mutateAsync({ id, data: { panels: JSON.stringify(normalized) } });
    boards.value = boards.value.map((item) => item.$id === id ? ({ ...item, panels: normalized } as Board) : item);
    persist();
  };

  /** Deletes a board document after checking workspace permissions. */
  const deleteBoard = async (id?: string) => {
    assertPermission([WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);
    if (!id || !boards.value.some((board) => board.$id === id)) return false;
    await deleteBoardMutation.mutateAsync(id);
    boards.value = boards.value.filter((board) => board.$id !== id);
    persist();
    return true;
  };

  return { boards, hydrated, createBoard, updateBoard, updatePanels, deleteBoard };
};
