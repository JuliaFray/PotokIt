export function getBoardApiUrl(workspaceSlug: string, boardSlug: string) {
  return `/api/workspaces/${workspaceSlug}/boards/${boardSlug}`;
}
