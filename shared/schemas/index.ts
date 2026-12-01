import { z } from 'zod'

export const createBoardSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional(),
})

export const createCardSchema = z.object({
  columnId: z.string().min(1),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().max(5000).optional(),
})

export const moveCardSchema = z.object({
  cardId: z.string().min(1),
  columnId: z.string().min(1),
  position: z.number().int().nonnegative(),
})

export type CreateBoardInput = z.infer<typeof createBoardSchema>
export type CreateCardInput = z.infer<typeof createCardSchema>
export type MoveCardInput = z.infer<typeof moveCardSchema>
