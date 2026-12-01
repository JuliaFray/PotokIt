import type { IColumn } from '../../types/kanban.types.ts';
import { EnumStatus } from '~/types/deals.types.ts';

export const KANBAN_DATA: IColumn[] = [
  {
    id: EnumStatus.TODO,
    name: 'Входящие',
    items: [],
  },
  {
    id: EnumStatus.TOBE,
    name: 'На согласовании',
    items: [],
  },
  {
    id: EnumStatus.IN_PROGRESS,
    name: 'В производстве',
    items: [],
  },
  {
    id: EnumStatus.PRODUCED,
    name: 'Произведено',
    items: [],
  },
  {
    id: EnumStatus.DONE,
    name: 'К отгрузке',
    items: [],
  },
];
