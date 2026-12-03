import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { ID, Query } from 'appwrite';
import { computed } from 'vue';
import { DB } from '~/config/appwrite.ts';
import { COLLECTION_BOARD_ID, COLLECTION_CARD_ID, DB_ID } from '~~/app.constants.ts';
import type { BoardColumn } from '~/types/board.types.ts';

export function useBoardCard(boardId: Ref<string>) {
  const columns = ref<BoardColumn[]>([
    { id: 'todo', name: 'К выполнению', position: 0, cards: [] },
    { id: 'progress', name: 'В работе', position: 1, cards: [] },
    { id: 'review', name: 'На проверке', position: 2, cards: [] },
    { id: 'done', name: 'Готово', position: 3, cards: [] },
  ]);

  const queryClient = useQueryClient();
  const cardQueryKey = computed(() => ['card', boardId.value] as const);

  const cardQuery = useQuery({
    queryKey: cardQueryKey,
    queryFn: () => {
      if (!boardId.value) {
        throw new Error('Доска не выбрана.');
      }

      return DB.listDocuments(DB_ID, COLLECTION_CARD_ID, [Query.equal('board', boardId.value)]);
    },
    enabled: computed(() => Boolean(boardId.value)),
    select: (data) => (data.documents ?? []) as unknown as BoardCard[],
  });

  const createCardMutation = useMutation({
    mutationFn: (card: { title: string; position: number }) =>
      DB.createDocument(DB_ID, COLLECTION_CARD_ID, ID.unique(), {
        ...card,
        board: boardId.value,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cardQueryKey.value }),
  });

  const updateCardMutation = useMutation({
    mutationFn: ({ cardId, position }: { cardId: string; position: number }) =>
      DB.updateDocument(DB_ID, COLLECTION_CARD_ID, cardId, { position }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cardQueryKey.value }),
  });

  const deleteCardMutation = useMutation({
    mutationFn: (cardId: string) => DB.deleteDocument(DB_ID, COLLECTION_CARD_ID, cardId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cardQueryKey.value }),
  });

  watch(
    cardQuery.data,
    (items) => {
      if (!items) return;

      columns.value = columns.value.map((column) => ({
        ...column,
        cards: items.filter((card) => card.position === column.position),
      }));
    },
    { immediate: true },
  );

  async function moveCard(cardId: string, targetColumnId: string) {
    const target = columns.value.find((column) => column.id === targetColumnId);
    const card = columns.value
      .flatMap((column) => column.cards)
      .find((item) => item.$id === cardId);

    if (!target || !card || !cardId) return;

    await updateCardMutation.mutateAsync({
      cardId,
      position: target.position,
    });
  }

  async function addCard(columnId: string, title: string) {
    const column = columns.value.find((item) => item.id === columnId);
    const cleanTitle = title.trim();

    if (!column || !cleanTitle || !boardId.value) return;

    await createCardMutation.mutateAsync({
      title: cleanTitle,
      position: column.position,
    });
  }

  async function deleteCard(cardId: string, columnId: string) {
    const column = columns.value.find((item) => item.id === columnId);
    const cardExists = column?.cards.some((card) => card.$id === cardId);

    if (!cardExists || !cardId) return;

    await deleteCardMutation.mutateAsync(cardId);
  }

  async function renameBoard(title: string) {
    const cleanTitle = title.trim();

    if (!cleanTitle || !boardId.value) return;

    await DB.updateDocument(DB_ID, COLLECTION_BOARD_ID, boardId.value, {
      name: cleanTitle,
    });

    // useBoard загружает доски с ключом ['board', workspaceId].
    // Инвалидация префикса обновит соответствующий запрос.
    await queryClient.invalidateQueries({ queryKey: ['board'] });
  }

  const boardTitle = computed(() => `Доска ${boardId.value}`);

  return { columns, boardTitle, moveCard, addCard, deleteCard, renameBoard };
}
