/** Builds the public route for a workspace. */
export function getWorkspaceUrl(slug: string) {
  return `/w/${slug}`;
}

/** Builds the public route for a board nested under its workspace. */
export function getBoardUrl(workspaceSlug: string, boardSlug: string) {
  return `/w/${workspaceSlug}/boards/${boardSlug}`;
}
