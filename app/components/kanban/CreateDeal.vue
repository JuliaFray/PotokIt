<script setup lang="ts">
import { useMutation } from '@tanstack/vue-query';
import { DB, ID } from '~/config/appwrite';
import { COLLECTION_DEALS, DB_ID } from '~~/app.constants.ts';
import type { IDeal } from '~/types/deals.types.ts';
import { ref } from 'vue';

const isOpenForm = ref(false);

interface IDealFormState extends Pick<IDeal, 'name' | 'price'> {
  customer: {
    email: string;
    name: string;
  };
  status: string;
}

const props = defineProps({
  status: {
    type: String,
    default: '',
  },
  refetch: {
    type: Function,
  },
});

const { handleSubmit, defineField, handleReset } = useForm<IDealFormState>({
  initialValues: {
    status: props.status,
  },
});

const [name, nameAttrs] = defineField('name');
const [price, priceAttrs] = defineField('price');
const [customerEmail, customerEmailAttrs] = defineField('customer.email');
const [customerName, customerNameAttrs] = defineField('customer.name');

const { mutate, isPending } = useMutation({
  mutationKey: ['create a new deal'],
  mutationFn: (data: IDealFormState) =>
    DB.createDocument(DB_ID, COLLECTION_DEALS, ID.unique(), data),
  onSuccess() {
    props.refetch && props.refetch();
    handleReset();
  },
});

const onSubmit = handleSubmit((values: IDeal) => {
  mutate(values);
});
</script>

<template>
  <div class="text-center mb-2">
    <button
      class="transition-all opacity-10 hover:opacity-100 hover:text-[#a252c8]"
      @click="isOpenForm = !isOpenForm"
    >
      <Icon
        v-if="isOpenForm"
        name="radix-icons:arrow-up"
        class="fade-in-100 fade-out-0"
        size="35"
      />
      <Icon v-else name="radix-icons:plus-circled" class="fade-in-100 fade-out-0" size="35" />
    </button>
  </div>

  <form v-if="isOpenForm" class="form" @submit="onSubmit">
    <UiInput
      v-model="name"
      placeholder="Наименование"
      v-bind="nameAttrs"
      type="text"
      class="input"
    />
    <UiInput v-model="price" placeholder="Сумма" v-bind="priceAttrs" type="text" class="input" />

    <UiInput
      v-model="customerEmail"
      placeholder="Email"
      v-bind="customerEmailAttrs"
      type="text"
      class="input"
    />
    <UiInput
      v-model="customerName"
      placeholder="Компания"
      v-bind="customerNameAttrs"
      type="text"
      class="input"
    />
    <button class="btn" :disabled="isPending">
      {{ isPending ? 'Загрузка...' : 'Добавить' }}
    </button>
  </form>
</template>

<style scoped>
.input {
  @apply border-[#161c26] mb-2 placeholder:text-[#748092] focus:border-border transition-colors;
}

.btn {
  @apply text-xs border py-1 px-2 rounded border-[#161c26] hover:border-[#482c65] transition-colors text-[#aebed5] hover:text-white;
}

.form {
  @apply mb-3 block;
  animation: show 0.3s ease-in-out;
}

@keyframes show {
  from {
    @apply border-[#a252c83d];
    transform: translateY(-35px);
    opacity: 0.4;
  }

  90% {
    @apply border-[#a252c83d];
  }

  to {
    @apply border-transparent;
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
