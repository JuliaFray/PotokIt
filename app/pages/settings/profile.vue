<script lang="ts" setup>
import { account } from '~/config/appwrite.ts';

const authStore = useAuthStore();
const name = ref(authStore.user.name ?? '');
const email = ref(authStore.user.email ?? '');
const currentPassword = ref('');
const saving = ref(false);
const error = ref('');
const success = ref('');
const emailChanged = computed(() => email.value.trim() !== authStore.user.email);

const saveProfile = async () => {
  error.value = '';
  success.value = '';
  const cleanName = name.value.trim();
  const cleanEmail = email.value.trim();
  if (!cleanName || !cleanEmail) {
    error.value = 'Заполните имя и адрес электронной почты.';
    return;
  }
  if (emailChanged.value && !currentPassword.value) {
    error.value = 'Для изменения почты введите текущий пароль.';
    return;
  }

  saving.value = true;
  try {
    await account.updateName(cleanName);
    if (emailChanged.value) {
      await account.updateEmail(cleanEmail, currentPassword.value);
    }
    const user = await account.get();
    authStore.setAuth({ ...user, status: true });
    name.value = authStore.user.name ?? cleanName;
    email.value = authStore.user.email;
    currentPassword.value = '';
    success.value = emailChanged.value
      ? 'Профиль обновлён. Для нового адреса может потребоваться подтверждение.'
      : 'Имя профиля обновлено.';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось сохранить профиль.';
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="max-w-2xl">
    <div class="mb-6">
      <h2 class="text-xl font-semibold">Профиль</h2>
      <p class="mt-1 text-sm text-muted-foreground">Измените имя и почту, связанные с аккаунтом.</p>
    </div>
    <form class="space-y-5" @submit.prevent="saveProfile">
      <label class="block space-y-2 text-sm font-medium" for="profile-name">
        <span>Имя</span>
        <input
          id="profile-name"
          v-model="name"
          autocomplete="name"
          maxlength="128"
          required
          class="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <label class="block space-y-2 text-sm font-medium" for="profile-email">
        <span>Электронная почта</span>
        <input
          id="profile-email"
          v-model="email"
          type="email"
          autocomplete="email"
          required
          class="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <label v-if="emailChanged" class="block space-y-2 text-sm font-medium" for="profile-password">
        <span>Текущий пароль для подтверждения смены почты</span>
        <input
          id="profile-password"
          v-model="currentPassword"
          type="password"
          autocomplete="current-password"
          required
          class="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <p v-if="error" class="text-sm text-red-500" role="alert">{{ error }}</p>
      <p v-if="success" class="text-sm text-emerald-600" role="status">{{ success }}</p>
      <UiButton type="submit" :disabled="saving">
        {{ saving ? 'Сохранение…' : 'Сохранить изменения' }}
      </UiButton>
    </form>
  </div>
</template>
