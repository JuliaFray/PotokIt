export interface CreateBoardInput {
  name: string;
  description: string;
  color: BoardColor;
}

export interface BoardColumn {
  id: string;
  name: string;
  position: number;
  cards: BoardCard[];
}

export interface BoardCard {
  $id: string;
  title: string;
  description?: string;
  position: number;
  commentsCount?: number;
  dueDate?: string;
}
