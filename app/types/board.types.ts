export interface CreateBoardInput {
  name: string;
  description: string;
  color: BoardColor;
}

export interface BoardColumnDefinition {
  id: string;
  name: string;
  position: number;
}

export interface BoardColumn extends BoardColumnDefinition {
  cards: BoardCard[];
}

export interface BoardPanel {
  id: string;
  name: string;
  position: number;
  columns: BoardColumnDefinition[];
}

export interface BoardComment {
  $id: string;
  author: string;
  body: string;
  $createdAt: string;
}

export enum CardTypes {
  CARD = 'Card',
  BUG = 'Bug',
  FEATURE = 'Feature',
}

export interface BoardCard {
  $id: string;
  $createdAt?: string;
  title: string;
  description?: string;
  position: number;
  panelId?: string;
  columnId?: string;
  movedAt?: string;
  members?: string[];
  tags?: string[];
  comments?: BoardComment[];
  commentsCount?: number;
  dueDate?: string;
  cardType: CardTypes;
}

export interface BoardCardInput {
  title: string;
  description?: string;
  members?: string[];
  tags?: string[];
  comments?: BoardComment[];
  cardType?: CardTypes;
}
