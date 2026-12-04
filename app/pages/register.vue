<script lang="ts" setup>
import { account, ID } from '~/config/appwrite';
import { useLoadingStore } from '../stores/loading.store';
import { useRouter } from 'vue-router';
import { ref } from 'vue';

useHead({ title: 'Регистрация | PotokIt' });

const loaderStore = useLoadingStore();
const router = useRouter();
const nameRef = ref('');
const emailRef = ref('');
const passRef = ref('');
const error = ref('');

async function register() {
  error.value = '';
  const name = nameRef.value.trim();
  if (!name) {
    error.value = 'Укажите имя, которое будет отображаться в аккаунте.';
    return;
  }

  loaderStore.set(true);
  try {
    await account.create(ID.unique(), emailRef.value.trim(), passRef.value, name);
    await router.push('/login?registered=1');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось создать аккаунт.';
  } finally {
    loaderStore.set(false);
  }
}
</script>

<template>
  <main class="register-page">
    <section class="register-panel">
      <div class="register-copy">
        <p class="register-eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО ДЛЯ КОМАНДЫ</p>
        <h1>Начните строить<br /><span>вместе.</span></h1>
        <p>Создайте аккаунт, соберите команду и превратите планы в понятные шаги.</p>
      </div>
      <div class="register-decoration" aria-hidden="true">
        <span>✓</span><span>↗</span><span>•••</span>
      </div>
      <small class="register-panel__footer">Организуйте работу. Вместе.</small>
    </section>

    <section class="register-form-area">
      <form class="register-card" @submit.prevent="register">
        <p class="register-card__eyebrow">Новый аккаунт</p>
        <h2>Создайте аккаунт</h2>
        <p class="register-card__hint">Заполните данные, чтобы начать работу в PotokIt.</p>
        <p v-if="error" class="register-error" role="alert">{{ error }}</p>
        <label for="register-name">Имя для отображения</label>
        <UiInput
          id="register-name"
          v-model="nameRef"
          autocomplete="name"
          placeholder="Например, Анна Смирнова"
          maxlength="128"
          required
        />
        <label for="register-email">Email</label>
        <UiInput
          id="register-email"
          v-model="emailRef"
          autocomplete="email"
          placeholder="name@company.com"
          type="email"
          required
        />
        <label for="register-password">Пароль</label>
        <UiInput
          id="register-password"
          v-model="passRef"
          autocomplete="new-password"
          placeholder="Не менее 8 символов"
          type="password"
          minlength="8"
          required
        />
        <div class="register-card__actions">
          <UiButton class="register-submit" type="submit"
            >Создать аккаунт <Icon name="lucide:arrow-right" size="17"
          /></UiButton>
          <p>Уже зарегистрированы? <NuxtLink to="/login">Войти</NuxtLink></p>
        </div>
        <p class="register-card__note">
          Ваше имя будет видно участникам ваших рабочих пространств.
        </p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.register-page {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(350px, 0.92fr) 1.08fr;
  background: #fff;
}
.register-panel {
  position: relative;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  overflow: hidden;
  padding: 36px clamp(28px, 6vw, 88px);
  color: #fff;
  background: #19233b;
}
.register-brand {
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
.register-brand__mark {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  background: #655df5;
}
.register-copy {
  z-index: 1;
  margin: auto 0 32px;
}
.register-eyebrow,
.register-card__eyebrow {
  color: #a9a5ff;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.14em;
}
.register-copy h1 {
  margin: 16px 0;
  font-size: clamp(36px, 4vw, 56px);
  font-weight: 720;
  letter-spacing: -0.055em;
  line-height: 1.1;
}
.register-copy h1 span {
  color: #a9a5ff;
}
.register-copy > p:last-child {
  max-width: 420px;
  color: #b8c2d5;
  font-size: 15px;
  line-height: 1.75;
}
.register-decoration {
  display: flex;
  align-items: center;
  gap: 15px;
  height: 245px;
  margin: 4px -20px 34px;
  padding: 35px;
  transform: rotate(-3deg);
  border: 1px solid rgb(255 255 255 / 17%);
  border-radius: 18px;
  background: linear-gradient(145deg, rgb(255 255 255 / 12%), rgb(255 255 255 / 4%));
  box-shadow: 0 24px 65px rgb(0 0 0 / 20%);
}
.register-decoration span {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 16px;
  color: #c9c6ff;
  background: rgb(101 93 245 / 22%);
  font-size: 24px;
  font-weight: 700;
}
.register-decoration span:nth-child(2) {
  margin-top: 55px;
  color: #a8ead0;
  background: rgb(62 183 137 / 16%);
}
.register-decoration span:nth-child(3) {
  margin-top: -35px;
  color: #ffd997;
  background: rgb(232 171 62 / 15%);
  font-size: 18px;
}
.register-panel__footer {
  z-index: 1;
  color: #8f9bb2;
  font-size: 12px;
}
.register-form-area {
  display: grid;
  place-items: center;
  padding: 36px 24px;
}
.register-card {
  width: min(100%, 410px);
}
.register-card__eyebrow {
  margin-bottom: 12px;
  color: #655df5;
}
.register-card h2 {
  margin: 0;
  color: #20283a;
  font-size: 30px;
  font-weight: 720;
  letter-spacing: -0.04em;
}
.register-card__hint {
  margin: 8px 0 23px;
  color: #7d8494;
  font-size: 14px;
}
.register-card label {
  display: block;
  margin: 16px 0 8px;
  color: #384155;
  font-size: 13px;
  font-weight: 650;
}
.register-card :deep(input) {
  height: 46px;
  border-radius: 9px;
  background: #fbfcfe;
}
.register-card__actions {
  display: grid;
  gap: 16px;
  margin-top: 25px;
}
.register-submit {
  display: flex;
  width: 100%;
  height: 46px;
  justify-content: center;
  gap: 10px;
}
.register-card__actions p {
  margin: 0;
  color: #7d8494;
  font-size: 13px;
  text-align: center;
}
.register-card__actions a {
  color: #655df5;
  font-weight: 650;
  text-decoration: none;
}
.register-card__actions a:hover {
  text-decoration: underline;
}
.register-card__note {
  margin-top: 22px;
  color: #9298a6;
  font-size: 11px;
  line-height: 1.6;
  text-align: center;
}
.register-error {
  margin: 12px 0;
  padding: 11px 12px;
  border-radius: 8px;
  color: #a62b38;
  background: #fff0f1;
  font-size: 13px;
  line-height: 1.5;
}
@media (max-width: 800px) {
  .register-page {
    grid-template-columns: 1fr;
  }
  .register-panel {
    min-height: 300px;
    padding: 24px;
  }
  .register-copy {
    margin: 40px 0 12px;
  }
  .register-copy h1 {
    font-size: 38px;
  }
  .register-decoration,
  .register-panel__footer {
    display: none;
  }
  .register-form-area {
    padding: 42px 24px;
  }
}
</style>
