import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import type { MaybeRefOrGetter } from 'vue';
import { computed, toValue, watch } from 'vue';
import { DB, ID } from '~/config/appwrite.ts';
import type { CreateBoardInput } from '~/types/board.types.ts';
import type { Board } from '~/types/workspace.types.ts';
import { COLLECTION_BOARD_ID, DB_ID } from '~~/app.constants.ts';

const STORAGE_KEY = 'potokit.boards.v1';

type WorkspaceBoard = Board & { workspace: string };

export const useBoard = (workspaceId: MaybeRefOrGetter<string>) => {
  const boards = useState<Board[]>('boards', (): Board[] => []);
  const hydrated = useState('boards-hydrated', () => false);

  const queryClient = useQueryClient();
  const currentWorkspaceId = () => toValue(workspaceId);
  const boardQueryKey = computed(() => ['board', currentWorkspaceId()] as const);

  const boardQuery = useQuery({
    queryKey: boardQueryKey,
    enabled: computed(() => Boolean(currentWorkspaceId())),
    queryFn: ({ queryKey }) => {
      const selectedWorkspaceId = queryKey[1];
      if (!selectedWorkspaceId) {
        return Promise.reject(new Error('Рабочее пространство не выбрано.'));
      }

      return DB.listDocuments(DB_ID, COLLECTION_BOARD_ID, [
        Query.contains('workspace.$id', [selectedWorkspaceId]),
      ]);
    },
    select: (data) =>
      (data.documents ?? []).map((document) => ({
        ...document,
        id: document.$id,
      })) as unknown as Board[],
  });

  const createBoardMutation = useMutation({
    mutationKey: ['createBoard'],
    mutationFn: (board: WorkspaceBoard) =>
      DB.createDocument(DB_ID, COLLECTION_BOARD_ID, ID.unique(), board),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });

  const updateBoardMutation = useMutation({
    mutationKey: ['updateBoard'],
    mutationFn: (board: Board) => DB.updateDocument(DB_ID, COLLECTION_BOARD_ID, board.$id!, board),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });

  const deleteBoardMutation = useMutation({
    mutationKey: ['deleteBoard'],
    mutationFn: (id: string) => DB.deleteDocument(DB_ID, COLLECTION_BOARD_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey.value }),
  });

  const persist = () => {
    if (import.meta.client) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(boards.value));
    }
  };

  watch(
    currentWorkspaceId,
    () => {
      boards.value = [];
      hydrated.value = false;
    },
    { immediate: true },
  );

  watch(
    boardQuery.data,
    (items) => {
      if (!items) {
        return;
      }
      boards.value = items;
      hydrated.value = true;
    },
    { immediate: true },
  );

  const createBoard = async (input: CreateBoardInput): Promise<Board> => {
    const { name, description, color } = input;
    const cleanName = name.trim();
    const workspace = currentWorkspaceId();
    if (!cleanName || !workspace) {
      throw new Error('Укажите название доски и рабочего пространства.');
    }

    const board: WorkspaceBoard = {
      name: cleanName,
      slug: createSlug(
        cleanName,
        boards.value.map((b) => b.name),
        'board',
      ),
      ...(description?.trim() ? { description: description.trim() } : {}),
      workspace: workspace,
      color: color,
      columns: [],
    };

    const response = await createBoardMutation.mutateAsync(board);
    const createdBoard: Board = { ...board, $id: response.$id };
    boards.value = [createdBoard, ...boards.value];
    persist();

    return createdBoard;
  };

  const updateBoard = async (name: string, id?: string, description?: string) => {
    const cleanName = name.trim();
    if (!cleanName || !id) {
      throw new Error('Укажите название доски.');
    }

    const board = boards.value.find((item) => item.$id === id);
    if (!board) {
      throw new Error('Доска не найдена в этом рабочем пространстве.');
    }

    const updatedBoard: Board = {
      ...board,
      name: cleanName,
      description: description?.trim() || undefined,
    };
    await updateBoardMutation.mutateAsync(updatedBoard);
    boards.value = boards.value.map((item) => (item.$id === id ? updatedBoard : item));
    persist();
  };

  const deleteBoard = async (id?: string) => {
    const exists = boards.value.some((board) => board.$id === id);
    if (!exists || !id) {
      return false;
    }

    await deleteBoardMutation.mutateAsync(id);
    boards.value = boards.value.filter((board) => board.$id !== id);
    persist();
    return true;
  };

  return { boards, hydrated, createBoard, updateBoard, deleteBoard };
};
