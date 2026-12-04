import { WorkspaceRole } from '~/types/workspace.types.ts';

export enum PermissionTypes {
  CreateWorkSpace,
  EditWorkSpace,
  ReadWorkSpace,
  CreateBoard,
  EditBoard,
  ReadBoard,
  DeleteBoard,
  CreateCard,
  EditCard,
  ReadCard,
  DeleteCard,
  ManageMembers,
}

export const rolePermissions: Record<WorkspaceRole, readonly PermissionTypes[]> = {
  [WorkspaceRole.OWNER]: [
    PermissionTypes.ReadWorkSpace,
    PermissionTypes.EditWorkSpace,
    PermissionTypes.CreateWorkSpace,
    PermissionTypes.ReadBoard,
    PermissionTypes.CreateBoard,
    PermissionTypes.EditBoard,
    PermissionTypes.DeleteBoard,
    PermissionTypes.ReadCard,
    PermissionTypes.CreateCard,
    PermissionTypes.EditCard,
    PermissionTypes.DeleteCard,
    PermissionTypes.ManageMembers,
  ],
  [WorkspaceRole.ADMIN]: [
    PermissionTypes.ReadWorkSpace,
    PermissionTypes.EditWorkSpace,
    PermissionTypes.CreateWorkSpace,
    PermissionTypes.ReadBoard,
    PermissionTypes.CreateBoard,
    PermissionTypes.EditBoard,
    PermissionTypes.DeleteBoard,
    PermissionTypes.ReadCard,
    PermissionTypes.CreateCard,
    PermissionTypes.EditCard,
    PermissionTypes.DeleteCard,
    PermissionTypes.ManageMembers,
  ],
  [WorkspaceRole.MEMBER]: [
    PermissionTypes.ReadWorkSpace,
    PermissionTypes.ReadBoard,
    PermissionTypes.ReadCard,
    PermissionTypes.CreateCard,
    PermissionTypes.EditCard,
  ],
  [WorkspaceRole.VIEWER]: [
    PermissionTypes.ReadWorkSpace,
    PermissionTypes.ReadBoard,
    PermissionTypes.ReadCard,
  ],
};
