import { defineStore } from 'pinia';

interface IAuthStore {
  $id: string;
  name?: string;
  email: string;
  status: boolean;
}

const defaultValue: { user: IAuthStore } = {
  user: {
    $id: '',
    email: '',
    status: false,
  },
};

export const useAuthStore = defineStore('auth', {
  state: () => defaultValue,
  getters: {
    isAuth: (state) => !!state.user.status,
  },
  actions: {
    clearAuth() {
      this.$patch(defaultValue);
    },
    setAuth(data: IAuthStore) {
      this.$patch({ user: data });
    },
  },
});
