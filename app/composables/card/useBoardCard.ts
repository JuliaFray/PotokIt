import type { BoardColumn } from '~/types/board.types.ts';

export function useBoardCard(boardId: Ref<string>) {
  const boardTitles: Record<string, string> = {
    product: 'Продуктовая доска',
    marketing: 'Маркетинг',
    operations: 'Операционные задачи',
  };

  const columns = ref<BoardColumn[]>([
    {
      id: 'todo',
      name: 'К выполнению',
      position: 0,
      cards: [
        {
          id: 'task-1',
          title: 'Подготовить макеты',
          description: 'Собрать основные экраны и состояния.',
          position: 0,
          commentsCount: 2,
          dueDate: 'Сегодня',
        },
        { id: 'task-2', title: 'Собрать требования', position: 1, commentsCount: 0 },
      ],
    },
    {
      id: 'progress',
      name: 'В работе',
      position: 1,
      cards: [
        {
          id: 'task-3',
          title: 'Реализовать API',
          description: 'Подготовить endpoints для досок и карточек.',
          position: 0,
          commentsCount: 4,
          dueDate: 'Завтра',
        },
      ],
    },
    {
      id: 'review',
      name: 'На проверке',
      position: 2,
      cards: [{ id: 'task-4', title: 'Проверить авторизацию', position: 0, commentsCount: 1 }],
    },
    {
      id: 'done',
      name: 'Готово',
      position: 3,
      cards: [],
    },
  ]);

  function moveCard(cardId: string, targetColumnId: string) {
    let movedCard;
    for (const column of columns.value) {
      const index = column.cards.findIndex((card) => card.id === cardId);
      if (index >= 0) {
        movedCard = column.cards.splice(index, 1)[0];
        break;
      }
    }

    const target = columns.value.find((column) => column.id === targetColumnId);
    if (movedCard && target && !target.cards.some((card) => card.id === cardId)) {
      movedCard.position = target.cards.length;
      target.cards.push(movedCard);
    }
  }

  function addCard(columnId: string, title: string) {
    const column = columns.value.find((item) => item.id === columnId);
    if (!column) {
      return;
    }
    column.cards.push({
      id: `card-${Date.now()}`,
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
    column.cards = column.cards.filter((card) => card.id !== cardId);
    column.cards.forEach((card, index) => {
      card.position = index;
    });
  }

  function renameBoard(title: string) {
    boardTitles[boardId.value] = title;
  }

  const boardTitle = computed(() => boardTitles[boardId.value] ?? `Доска ${boardId.value}`);

  return { columns, boardTitle, moveCard, addCard, deleteCard, renameBoard };
}
