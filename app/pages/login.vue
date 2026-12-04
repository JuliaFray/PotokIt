<script lang="ts" setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { account } from '~/config/appwrite';
import { useAuthStore } from '../stores/auth.store';
import { useLoadingStore } from '../stores/loading.store';

useHead({ title: 'Вход | PotokIt' });

const loaderStore = useLoadingStore();
const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();
const emailRef = ref('');
const passRef = ref('');
const error = ref('');
const registered = computed(() => route.query.registered === '1');

const login = async () => {
  error.value = '';
  loaderStore.set(true);
  try {
    await account.createEmailPasswordSession(emailRef.value, passRef.value);
    const user = await account.get();
    authStore.setAuth({
      $id: user.$id,
      email: user.email,
      name: user.name,
      status: true,
    });
    await router.push('/');
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : 'Не удалось войти. Проверьте email и пароль.';
  } finally {
    loaderStore.set(false);
  }
};
</script>

<template>
  <main class="login-page">
    <section class="login-panel">
      <div class="login-copy">
        <p class="login-eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО ДЛЯ КОМАНДЫ</p>
        <h1>Планы становятся<br /><span>результатом.</span></h1>
        <p>
          Соберите задачи команды в одном месте, следите за прогрессом и двигайтесь вперёд вместе.
        </p>
      </div>
      <div class="login-decoration" aria-hidden="true">
        <div class="login-decoration__board">
          <span></span><span></span><span></span><i></i><i></i><i></i><i></i>
        </div>
        <div class="login-decoration__glow"></div>
      </div>
      <small class="login-panel__footer">Просто организуйте работу. Вместе.</small>
    </section>

    <section class="login-form-area">
      <form class="login-card" @submit.prevent="login">
        <p class="login-card__eyebrow">С возвращением</p>
        <h2>Войдите в аккаунт</h2>
        <p class="login-card__hint">Введите данные, чтобы продолжить работу.</p>
        <p v-if="registered" class="login-success" role="status">
          Аккаунт создан. Теперь войдите, используя свои данные.
        </p>
        <p v-if="error" class="login-error" role="alert">{{ error }}</p>
        <label for="login-email">Email</label>
        <UiInput
          id="login-email"
          v-model="emailRef"
          autocomplete="email"
          placeholder="name@company.com"
          type="email"
          required
        />
        <label for="login-password">Пароль</label>
        <UiInput
          id="login-password"
          v-model="passRef"
          autocomplete="current-password"
          placeholder="Введите пароль"
          type="password"
          required
        />
        <div class="login-card__actions">
          <UiButton class="login-submit" type="submit"
            >Войти <Icon name="lucide:arrow-right" size="17"
          /></UiButton>
          <NuxtLink class="login-register" to="/register">Создать аккаунт</NuxtLink>
        </div>
        <p class="login-card__note">
          Продолжая, вы безопасно входите в рабочее пространство PotokIt.
        </p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(350px, 0.92fr) 1.08fr;
  background: #fff;
}
.login-panel {
  position: relative;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  overflow: hidden;
  padding: 36px clamp(28px, 6vw, 88px);
  color: #fff;
  background: #19233b;
}
.login-brand {
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  color: white;
  font-size: 20px;
  font-weight: 750;
  letter-spacing: -0.05em;
  text-decoration: none;
}
.login-brand__mark {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  background: #655df5;
}
.login-copy {
  z-index: 1;
  margin: auto 0 32px;
}
.login-eyebrow,
.login-card__eyebrow {
  color: #a9a5ff;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.14em;
}
.login-copy h1 {
  margin: 16px 0;
  font-size: clamp(36px, 4vw, 56px);
  font-weight: 720;
  letter-spacing: -0.055em;
  line-height: 1.1;
}
.login-copy h1 span {
  color: #a9a5ff;
}
.login-copy > p:last-child {
  max-width: 420px;
  color: #b8c2d5;
  font-size: 15px;
  line-height: 1.75;
}
.login-decoration {
  position: relative;
  height: 245px;
  margin: 4px -20px 34px;
}
.login-decoration__board {
  position: absolute;
  z-index: 1;
  top: 24px;
  left: 3%;
  display: grid;
  width: 92%;
  height: 190px;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding: 18px;
  transform: rotate(-4deg);
  border: 1px solid rgb(255 255 255 / 17%);
  border-radius: 17px;
  background: rgb(255 255 255 / 8%);
  box-shadow: 0 24px 65px rgb(0 0 0 / 24%);
  backdrop-filter: blur(12px);
}
.login-decoration__board span {
  height: 8px;
  border-radius: 8px;
  background: rgb(255 255 255 / 18%);
}
.login-decoration__board i {
  height: 43px;
  border: 1px solid rgb(255 255 255 / 9%);
  border-radius: 8px;
  background: linear-gradient(140deg, rgb(255 255 255 / 17%), rgb(255 255 255 / 6%));
}
.login-decoration__glow {
  position: absolute;
  right: 6%;
  bottom: 4px;
  width: 220px;
  height: 150px;
  border-radius: 50%;
  background: #655df5;
  filter: blur(85px);
  opacity: 0.48;
}
.login-panel__footer {
  z-index: 1;
  color: #8f9bb2;
  font-size: 12px;
}
.login-form-area {
  display: grid;
  place-items: center;
  padding: 36px 24px;
}
.login-card {
  width: min(100%, 410px);
}
.login-card__eyebrow {
  margin-bottom: 12px;
  color: #655df5;
}
.login-card h2 {
  margin: 0;
  color: #20283a;
  font-size: 30px;
  font-weight: 720;
  letter-spacing: -0.04em;
}
.login-card__hint {
  margin: 8px 0 30px;
  color: #7d8494;
  font-size: 14px;
}
.login-card label {
  display: block;
  margin: 18px 0 8px;
  color: #384155;
  font-size: 13px;
  font-weight: 650;
}
.login-card :deep(input) {
  height: 46px;
  border-radius: 9px;
  background: #fbfcfe;
}
.login-card__actions {
  display: grid;
  gap: 10px;
  margin-top: 26px;
}
.login-submit,
.login-register {
  width: 100%;
  height: 46px;
}
.login-submit {
  display: flex;
  justify-content: center;
  gap: 10px;
}
.login-register {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #e0e4ed;
  border-radius: 9px;
  color: #384155;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.16s ease;
}
.login-register:hover {
  background: #f5f6fa;
}
.login-card__note {
  margin-top: 24px;
  color: #9298a6;
  font-size: 11px;
  line-height: 1.6;
  text-align: center;
}
.login-success,
.login-error {
  margin: 14px 0;
  padding: 11px 12px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.5;
}
.login-success {
  color: #176b46;
  background: #eaf8f1;
}
.login-error {
  color: #a62b38;
  background: #fff0f1;
}
@media (max-width: 800px) {
  .login-page {
    grid-template-columns: 1fr;
  }
  .login-panel {
    min-height: 320px;
    padding: 24px;
  }
  .login-copy {
    margin: 48px 0 12px;
  }
  .login-copy h1 {
    font-size: 38px;
  }
  .login-decoration,
  .login-panel__footer {
    display: none;
  }
  .login-form-area {
    padding: 42px 24px;
  }
}
</style>
