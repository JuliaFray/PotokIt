import { defineStore } from 'pinia';

interface ILoadingStore {
  status: boolean;
}

const defaultValue: ILoadingStore = {
  status: false,
};

export const useLoadingStore = defineStore('loading', {
  state: () => defaultValue,
  getters: {
    isLoading: (state) => !!state.status,
  },
  actions: {
    clear() {
      this.$patch(defaultValue);
    },
    toggle() {
      this.$patch({ status: !this.status });
    },
    set(val: boolean) {
      this.$patch({ status: val });
    },
  },
});
