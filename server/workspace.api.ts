export function getWorkspaceUrl(slug: string) {
  return `/w/${slug}`;
}

export function getBoardUrl(workspaceSlug: string, boardSlug: string) {
  return `/w/${workspaceSlug}/boards/${boardSlug}`;
}
