<script lang="ts" setup>
import Menu from '~/components/layout/Menu.vue';
import { logout } from '~/composables/auth/useAuth.ts';

const router = useRouter();
const authStore = useAuthStore();
const userLabel = computed(() => authStore.user.name || authStore.user.email || 'Пользователь');
const userInitials = computed(() => userLabel.value.trim().slice(0, 2).toLocaleUpperCase('ru'));
</script>

<template>
  <aside class="app-sidebar">
    <NuxtLink to="/" class="app-brand" aria-label="PotokIt — главная">
      <span class="app-brand__mark"><Icon name="lucide:layers-3" size="21" /></span>
      <span class="app-brand__name">potokit<span>workspace</span></span>
    </NuxtLink>

    <div class="app-sidebar__caption">РАБОЧЕЕ ПРОСТРАНСТВО</div>
    <Menu />

    <div class="app-sidebar__bottom">
      <NuxtLink to="/settings/profile" class="app-user" aria-label="Общие настройки профиля">
        <span class="app-user__avatar">{{ userInitials }}</span>
        <span class="app-user__details"
          ><strong>{{ userLabel }}</strong
          ><small>Аккаунт</small></span
        >
        <Icon class="app-user__settings" name="lucide:settings-2" size="17" aria-hidden="true" />
      </NuxtLink>
      <button class="app-logout" type="button" @click="logout(router)">
        <Icon name="lucide:log-out" size="17" />
        <span>Выйти</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: sticky;
  top: 0;
  display: flex;
  height: 100vh;
  min-height: 540px;
  flex-direction: column;
  padding: 24px 16px 16px;
  color: #e8ecf5;
  background: var(--sidebar);
}

.app-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0 8px 42px;
  color: #fff;
  text-decoration: none;
}

.app-brand__mark {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 11px;
  color: #fff;
  background: #655df5;
}

.app-brand__name {
  font-size: 17px;
  font-weight: 750;
  letter-spacing: -0.04em;
}
.app-brand__name span {
  display: block;
  margin-top: 1px;
  color: #a4aec5;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.app-sidebar__caption {
  margin: 0 10px 12px;
  color: #8995ad;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.app-sidebar__bottom {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgb(255 255 255 / 10%);
}
.app-user {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  transition: background 0.16s ease;
}
.app-user:hover,
.app-user:focus-visible {
  background: rgb(255 255 255 / 8%);
  outline: none;
}
.app-user__avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  color: white;
  background: #746cf6;
  font-size: 12px;
  font-weight: 700;
}
.app-user__details {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 3px;
}
.app-user__details strong {
  overflow: hidden;
  color: #f4f6fb;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.app-user__details small {
  color: #9da8be;
  font-size: 11px;
}
.app-user__settings {
  flex: 0 0 auto;
  color: #9da8be;
}
.app-logout {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 11px;
  margin-top: 7px;
  padding: 10px;
  border: 0;
  border-radius: 8px;
  color: #b6bfd1;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  text-align: left;
  transition:
    background 0.16s ease,
    color 0.16s ease;
}
.app-logout:hover {
  color: white;
  background: rgb(255 255 255 / 8%);
}

@media (max-width: 760px) {
  .app-sidebar {
    position: relative;
    z-index: 5;
    height: auto;
    min-height: 0;
    padding: 12px 14px;
  }
  .app-brand {
    margin: 0 4px 14px;
  }
  .app-sidebar__caption,
  .app-sidebar__bottom {
    display: none;
  }
}
</style>
