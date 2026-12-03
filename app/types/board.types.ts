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

export interface BoardComment {
  $id: string;
  author: string;
  body: string;
  $createdAt: string;
}

export interface BoardCard {
  $id: string;
  $createdAt?: string;
  title: string;
  description?: string;
  position: number;
  movedAt?: string;
  members?: string[];
  tags?: string[];
  comments?: BoardComment[];
  commentsCount?: number;
  dueDate?: string;
}

export interface BoardCardInput {
  title: string;
  description?: string;
  members?: string[];
  tags?: string[];
  comments?: BoardComment[];
}
