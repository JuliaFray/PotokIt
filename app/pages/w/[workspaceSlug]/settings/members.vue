<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  useWorkspacePermissions,
  workspaceMemberList,
} from '~/composables/workspace/useWorkspacePermissions';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces';
import { PermissionTypes } from '~/types/permission.types.ts';
import { WorkspaceRole } from '~/types/workspace.types.ts';

definePageMeta({ middleware: ['auth', 'workspace'] });
const route = useRoute();
const { workspaces, setWorkspaceMember } = useWorkspaces();
const workspace = computed(() =>
  workspaces.value.find((item) => item.slug === String(route.params.workspaceSlug)),
);
const { can } = useWorkspacePermissions(workspace);
const memberEmail = ref('');
const selectedRole = ref<WorkspaceRole>(WorkspaceRole.VIEWER);
const error = ref('');
const roles = [
  { value: WorkspaceRole.ADMIN, label: 'Администратор — полное управление' },
  { value: WorkspaceRole.MEMBER, label: 'Участник — просмотр и редактирование карточек' },
  { value: WorkspaceRole.VIEWER, label: 'Наблюдатель — только просмотр' },
];
const saveMember = async () => {
  if (!workspace.value?.$id || !can(PermissionTypes.ManageMembers)) {
    return;
  }
  try {
    await setWorkspaceMember(workspace.value.$id, memberEmail.value, selectedRole.value);
    memberEmail.value = '';
    error.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось сохранить участника.';
  }
};
const removeMember = async (email: string) => {
  if (!workspace.value?.$id || !can(PermissionTypes.ManageMembers)) {
    return;
  }
  try {
    await setWorkspaceMember(workspace.value.$id, email);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось удалить участника.';
  }
};
</script>

<template>
  <main class="min-h-screen p-6 sm:p-8">
    <div class="mx-auto max-w-3xl">
      <header class="mb-8">
        <NuxtLink
          :to="`/w/${route.params.workspaceSlug}/boards`"
          class="text-sm text-muted-foreground hover:text-foreground"
          >← К доскам</NuxtLink
        >
        <h1 class="mt-3 text-3xl font-bold">Участники и полномочия</h1>
        <p class="mt-2 text-sm text-muted-foreground">
          {{ workspace?.name }} · управляйте доступом по email пользователя.
        </p>
      </header>

      <section
        v-if="can(PermissionTypes.ManageMembers)"
        class="mb-6 rounded-xl border border-border bg-card p-5"
      >
        <h2 class="mb-4 font-semibold">Добавить участника</h2>
        <form class="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="saveMember">
          <input
            v-model="memberEmail"
            type="email"
            required
            placeholder="Email участника"
            class="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <select
            v-model="selectedRole"
            class="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option v-for="role in roles" :key="role.value" :value="role.value">
              {{ role.label }}
            </option>
          </select>
          <UiButton type="submit">Сохранить</UiButton>
        </form>
        <p v-if="error" class="mt-3 text-sm text-red-400" role="alert">{{ error }}</p>
      </section>
      <p
        v-else
        class="mb-6 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground"
      >
        Изменять состав участников может только владелец или администратор.
      </p>

      <section class="rounded-xl border border-border bg-card">
        <h2 class="border-b border-border p-5 font-semibold">Участники</h2>
        <div v-if="workspace" class="divide-y divide-border">
          <div class="flex items-center justify-between gap-4 p-5">
            <div>
              <p class="font-medium">Владелец</p>
              <p class="text-xs text-muted-foreground">{{ workspace.userOwner }}</p>
            </div>
            <span class="rounded-full bg-primary/15 px-3 py-1 text-xs text-primary">Владелец</span>
          </div>
          <div
            v-for="member in workspaceMemberList(workspace)"
            :key="member.email"
            class="flex items-center justify-between gap-4 p-5"
          >
            <div>
              <p class="font-medium">{{ member.email }}</p>
              <p class="text-xs text-muted-foreground">{{ member.role }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="rounded-full bg-secondary px-3 py-1 text-xs">{{ member.role }}</span>
              <button
                v-if="can(PermissionTypes.ManageMembers)"
                type="button"
                class="text-xs text-red-400 hover:underline"
                @click="removeMember(member.email)"
              >
                Удалить
              </button>
            </div>
          </div>
          <p v-if="!workspace.members?.length" class="p-5 text-sm text-muted-foreground">
            Участники ещё не добавлены.
          </p>
        </div>
      </section>
      <section class="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 class="mb-3 font-semibold">Права ролей</h2>
        <ul class="space-y-2 text-sm text-muted-foreground">
          <li>
            <strong class="text-foreground">Администратор:</strong> управление пространством,
            досками, карточками и участниками.
          </li>
          <li>
            <strong class="text-foreground">Участник:</strong> просмотр досок, создание и
            редактирование карточек.
          </li>
          <li>
            <strong class="text-foreground">Наблюдатель:</strong> просмотр досок и карточек без
            изменений.
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>
