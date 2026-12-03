import { useQuery } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import { DB } from '~/config/appwrite.ts';
import type { BoardColumn } from '~/types/board.types.ts';
import { COLLECTION_CARD_ID, DB_ID } from '~~/app.constants.ts';

export function useBoardCard(boardId: Ref<string>) {
  const columns = ref<BoardColumn[]>([
    {
      id: 'todo',
      name: 'К выполнению',
      position: 0,
      cards: [],
    },
    {
      id: 'progress',
      name: 'В работе',
      position: 1,
      cards: [],
    },
    {
      id: 'review',
      name: 'На проверке',
      position: 2,
      cards: [],
    },
    {
      id: 'done',
      name: 'Готово',
      position: 3,
      cards: [],
    },
  ]);

  const authStore = useAuthStore();

  const cardQuery = useQuery({
    queryKey: ['card'],
    queryFn: () =>
      DB.listDocuments(DB_ID, COLLECTION_CARD_ID, [Query.equal('board', boardId.value)]),
    enabled: !!authStore.user.$id,
    select: (data) => (data.documents ?? []) as unknown as BoardCard[],
  });

  watch(
    cardQuery.data,
    (items) => {
      if (!items) {
        return;
      }
      columns.value = columns.value.map((col) => ({
        ...col,
        cards: items.filter((it) => it.position === col.position) || [],
      }));
    },
    { immediate: true },
  );

  const moveCard = (cardId: string, targetColumnId: string) => {
    let movedCard;
    for (const column of columns.value) {
      const index = column.cards.findIndex((card) => card.$id === cardId);
      if (index >= 0) {
        movedCard = column.cards.splice(index, 1)[0];
        break;
      }
    }

    const target = columns.value.find((column) => column.id === targetColumnId);
    if (movedCard && target && !target.cards.some((card) => card.$id === cardId)) {
      movedCard.position = target.cards.length;
      target.cards.push(movedCard);
    }
  };

  function addCard(columnId: string, title: string) {
    const column = columns.value.find((item) => item.id === columnId);
    if (!column) {
      return;
    }
    column.cards.push({
      $id: `card-${Date.now()}`,
      title,
      position: column.cards.length,
      commentsCount: 0,
    });
  }

  function deleteCard(cardId: string, columnId: string) {
    const column = columns.value.find((item) => item.id === columnId);
    if (!column) {
      return;
    }
    column.cards = column.cards.filter((card) => card.$id !== cardId);
    column.cards.forEach((card, index) => {
      card.position = index;
    });
  }

  function renameBoard(title: string) {
    // boardTitles[boardId.value] = title;
  }

  const boardTitle = computed(() => `Доска ${boardId.value}`);

  return { columns, boardTitle, moveCard, addCard, deleteCard, renameBoard };
}
