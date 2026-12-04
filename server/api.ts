/** Builds the API path for a board within a workspace. */
export function getBoardApiUrl(workspaceSlug: string, boardSlug: string) {
  return `/api/workspaces/${workspaceSlug}/boards/${boardSlug}`;
}
