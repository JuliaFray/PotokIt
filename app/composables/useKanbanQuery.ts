import { useQuery } from '@tanstack/vue-query';
import { Query } from 'appwrite';
import { DB } from '~/config/appwrite.ts';
import { COLLECTION_DEALS, DB_ID } from '~~/app.constants.ts';
import { KANBAN_DATA } from '../components/kanban/kanban.data.ts';
import type { IDeal } from '~/types/deals.types.ts';

export const useKanbanQuery = () => {
  return useQuery({
    queryKey: ['deals'],
    queryFn: () =>
      DB.listDocuments(DB_ID, COLLECTION_DEALS, [Query.select(['*', 'customer.*', 'comments.*'])]),
    select(data) {
      const newBoard = [...KANBAN_DATA];
      const deals = data.documents as unknown as IDeal[];

      for (const deal of deals) {
        const column = newBoard.find((col) => col.id === deal.status);
        if (column) {
          column.items.push({
            id: deal.$id,
            name: deal.name,
            price: deal.price,
            companyName: deal.customer.name,
            status: column.name,
            $createdAt: deal.$createdAt,
          });
        }
      }

      return newBoard;
    },
  });
};
