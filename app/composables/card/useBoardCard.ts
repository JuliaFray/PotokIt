import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { ID, Query } from 'appwrite';
import { computed } from 'vue';
import { DB } from '~/config/appwrite.ts';
import { type BoardCard, type BoardCardInput, type BoardCard as CardDoc, type BoardColumn, type BoardColumnDefinition, type BoardPanel, CardTypes } from '~/types/board.types.ts';
import { COLLECTION_BOARD_ID, COLLECTION_CARD_ID, DB_ID } from '~~/app.constants.ts';

const DEFAULT_PANEL_ID = 'default';
const LEGACY_COLUMN_IDS = ['todo', 'progress', 'review', 'done'];
type StoredCard = Omit<BoardCard, 'members' | 'tags' | 'comments'> & { members?: string | string[]; tags?: string | string[]; comments?: string | BoardCard['comments'] };

/** Converts Appwrite's array-or-JSON values into safe arrays. */
function parseStoredArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value !== 'string' || !value) return [];
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed as T[] : []; }
  catch { return []; }
}

/** Normalizes persisted card fields and assigns panel/column defaults to legacy cards. */
function normalizeCard(document: StoredCard): BoardCard {
  const panelId = document.panelId || DEFAULT_PANEL_ID;
  const legacyColumnId = LEGACY_COLUMN_IDS[document.position] ?? LEGACY_COLUMN_IDS[0];
  return { ...document, panelId, columnId: document.columnId || legacyColumnId, members: parseStoredArray<string>(document.members), tags: parseStoredArray<string>(document.tags), comments: parseStoredArray<NonNullable<BoardCard['comments']>[number]>(document.comments) };
}

/** Selects the fields serialized when creating or updating a card document. */
function serializeCardInput(input: BoardCardInput) {
  return { title: input.title, description: input.description ?? '', members: input.members ?? [], tags: input.tags ?? [], cardType: input.cardType ?? CardTypes.CARD };
}

/** Queries a board's cards and exposes mutations for card CRUD and location changes. */
export function useBoardCard(boardId: Ref<string>, panels: Ref<BoardPanel[]>) {
  const cards = ref<BoardCard[]>([]);
  const queryClient = useQueryClient();
  const cardQueryKey = computed(() => ['card', boardId.value] as const);
  const cardQuery = useQuery({
    queryKey: cardQueryKey,
    queryFn: () => {
      if (!boardId.value) throw new Error('Доска не выбрана.');
      return DB.listDocuments(DB_ID, COLLECTION_CARD_ID, [Query.equal('board', boardId.value)]);
    },
    enabled: computed(() => Boolean(boardId.value)),
    select: (data) => (data.documents ?? []).map((document) => normalizeCard(document as unknown as StoredCard)),
  });

  /** Invalidates this board's card query after a successful mutation. */
  const refreshCards = () => queryClient.invalidateQueries({ queryKey: cardQueryKey.value });
  const createCardMutation = useMutation({
    mutationFn: (input: { card: BoardCardInput; column: BoardColumnDefinition; panelId: string }) => DB.createDocument(DB_ID, COLLECTION_CARD_ID, ID.unique(), { ...serializeCardInput(input.card), position: input.column.position, columnId: input.column.id, panelId: input.panelId, movedAt: new Date().toISOString(), board: boardId.value }),
    onSuccess: refreshCards,
  });
  const updateCardMutation = useMutation({
    mutationFn: (input: { cardId: string; card: BoardCardInput }) => DB.updateDocument(DB_ID, COLLECTION_CARD_ID, input.cardId, serializeCardInput(input.card)),
    onSuccess: refreshCards,
  });
  const moveCardMutation = useMutation({
    mutationFn: (input: { cardId: string; column: BoardColumnDefinition; panelId: string }) => DB.updateDocument(DB_ID, COLLECTION_CARD_ID, input.cardId, { position: input.column.position, columnId: input.column.id, panelId: input.panelId, movedAt: new Date().toISOString() }),
    onSuccess: refreshCards,
  });
  const deleteCardMutation = useMutation({
    mutationFn: (cardId: string) => DB.deleteDocument(DB_ID, COLLECTION_CARD_ID, cardId),
    onSuccess: refreshCards,
  });
  watch(cardQuery.data, (items) => { if (items) cards.value = items; }, { immediate: true });

  /** Builds panel-aware column views, each populated with cards assigned to that location. */
  const columns = computed<BoardColumn[]>(() => panels.value.flatMap((panel) => panel.columns.map((column) => ({ ...column, cards: cards.value.filter((card) => card.panelId === panel.id && card.columnId === column.id) }))));

  /** Moves an existing card to a target panel and column. */
  const moveCard = async (cardId: string, targetColumnId: string, targetPanelId: string) => {
    const target = panels.value.find((panel) => panel.id === targetPanelId)?.columns.find((column) => column.id === targetColumnId);
    const card = cards.value.find((item) => item.$id === cardId);
    if (!target || !card || (card.columnId === target.id && card.panelId === targetPanelId)) return;
    await moveCardMutation.mutateAsync({ cardId, column: target, panelId: targetPanelId });
  };

  /** Creates a card in the selected panel and column after validating its title. */
  const addCard = async (columnId: string, input: BoardCardInput, panelId = DEFAULT_PANEL_ID) => {
    const column = panels.value.find((panel) => panel.id === panelId)?.columns.find((item) => item.id === columnId);
    const title = input.title.trim();
    if (!column || !title || !boardId.value) return;
    await createCardMutation.mutateAsync({ column, panelId, card: { ...input, title } });
  };

  /** Saves editable card metadata after validating the card title. */
  const updateCard = async (cardId: string, input: BoardCardInput) => {
    const title = input.title.trim();
    if (!cardId || !title) return;
    await updateCardMutation.mutateAsync({ cardId, card: { ...input, title } });
  };

  /** Deletes the requested card only if it belongs to the supplied column. */
  const deleteCard = async (cardId: string, columnId: string) => {
    if (!columns.value.some((column) => column.id === columnId && column.cards.some((card) => card.$id === cardId))) return;
    await deleteCardMutation.mutateAsync(cardId);
  };

  /** Renames the active board and refreshes board metadata. */
  const renameBoard = async (title: string) => {
    const cleanTitle = title.trim();
    if (!cleanTitle || !boardId.value) return;
    await DB.updateDocument(DB_ID, COLLECTION_BOARD_ID, boardId.value, { name: cleanTitle });
    await queryClient.invalidateQueries({ queryKey: ['board'] });
  };

  return { columns, boardTitle: computed(() => `Доска ${boardId.value}`), moveCard, addCard, updateCard, deleteCard, renameBoard };
}
