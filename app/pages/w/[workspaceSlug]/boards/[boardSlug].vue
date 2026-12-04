<script lang="ts" setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import BoardCanvas from '~/components/boards/BoardCanvas.vue';

definePageMeta({ middleware: ['auth', 'workspace'] });

const route = useRoute();
const boardSlug = computed(() => String(route.params.boardSlug));

useHead({ title: `${boardSlug.value} | PotokIt` });
</script>

<template>
  <BoardCanvas :board-slug="boardSlug" />
</template>
