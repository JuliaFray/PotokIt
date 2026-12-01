<script lang="ts" setup>
import { account, ID } from '~/config/appwrite';
import { useAuthStore } from '../stores/auth.store';
import { useLoadingStore } from '../stores/loading.store';
import { useRouter } from 'vue-router';
import { ref } from 'vue';

useHead({
  title: 'Login | PotokIt Kanban',
});

const loaderStore = useLoadingStore();
const authStore = useAuthStore();
const router = useRouter();

const emailRef = ref('');
const passRef = ref('');
const nameRef = ref('');

const login = async () => {
  loaderStore.toggle();
  await account.createEmailPasswordSession(emailRef.value, passRef.value);

  const response = await account.get();
  if (response) {
    authStore.setAuth({
      email: emailRef.value,
      name: nameRef.value,
      status: true,
    });
  }

  emailRef.value = '';
  passRef.value = '';

  await router.push('/');
  loaderStore.toggle();
};

const register = async () => {
  await account.create(ID.unique(), emailRef.value, passRef.value);
  await login();
};
</script>

<template>
  <div class="flex items-center justify-center min-h-screen w-full">
    <div class="rounded bg-sidebar w-1/4 p-5">
      <h1 class="text-2xl font-bold text-center mb-5">Login</h1>
      <form>
        <UiInput v-model="emailRef" placeholder="Email" type="email" class="mb-3" />
        <UiInput v-model="passRef" placeholder="Password" type="password" class="mb-3" />

        <div class="flex items-center justify-center gap-5">
          <UiButton type="button" @click="login">Login</UiButton>
          <UiButton type="button" @click="register">Register</UiButton>
        </div>
      </form>
    </div>
  </div>
</template>
