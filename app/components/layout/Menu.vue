<script lang="ts" setup>
import { computed } from 'vue';

const route = useRoute();
const workspaceSlug = computed(() => String(route.params.workspaceSlug ?? ''));
const links = computed(() => [
  {
    name: 'Рабочие пространства',
    to: '/',
    icon: 'lucide:panels-top-left',
    active: route.path === '/',
  },
  ...(workspaceSlug.value
    ? [
        {
          name: 'Доски',
          to: `/w/${encodeURIComponent(workspaceSlug.value)}/boards`,
          icon: 'lucide:layout-dashboard',
          active: route.path.includes('/boards'),
        },
        {
          name: 'Участники',
          to: `/w/${encodeURIComponent(workspaceSlug.value)}/settings/members`,
          icon: 'lucide:users-round',
          active: route.path.includes('/settings/members'),
        },
      ]
    : []),
]);
</script>

<template>
  <nav class="app-nav" aria-label="Основная навигация">
    <NuxtLink
      v-for="item in links"
      :key="item.name"
      :to="item.to"
      class="app-nav__link"
      :class="{ 'app-nav__link--active': item.active }"
      :aria-current="item.active ? 'page' : undefined"
    >
      <Icon :name="item.icon" size="18" aria-hidden="true" />
      <span>{{ item.name }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.app-nav {
  display: grid;
  gap: 5px;
}
.app-nav__link {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  border-radius: 9px;
  color: #b8c2d5;
  font-size: 13px;
  font-weight: 550;
  text-decoration: none;
  transition:
    color 0.16s ease,
    background 0.16s ease;
}
.app-nav__link:hover {
  color: #fff;
  background: rgb(255 255 255 / 7%);
}
.app-nav__link--active,
.app-nav__link--active:hover {
  color: #fff;
  background: #655df5;
  box-shadow: 0 5px 14px rgb(61 54 191 / 24%);
}
</style>
