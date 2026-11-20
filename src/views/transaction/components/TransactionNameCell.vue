<template>
  <div class="flex gap-5">
    <div v-if="transaction.source_type == 'yape_unmatched'">
      <img v-lazy="{
        src: 'yape-icon.png',
        loading: 'yape-icon.png',
        error: 'yape-icon.png'
      }" class="h-6" alt="Icono de Yape">
    </div>
    <div>
      <Badge
        v-if="transaction.frequency > 1 && (transaction.category_id == null || transaction.category_id === undefined)"
        variant="warning"
        class="me-2">
        {{ transaction.frequency }}
      </Badge>
      <span v-if="transaction.frequency_general" class="font-bold text-success underline"
        v-tooltip="`${titleFrequencyGeneral(transaction.frequency_general, transaction.source_type)}`">
        {{ transaction.detail_name }}
      </span>
      <span v-else>
        {{ transaction.detail_name }}
      </span>
      <Badge v-if="transaction.is_manual" variant="info" class="ml-2">
        MANUAL
      </Badge>
      <strong v-if="transaction.message"> ({{ transaction.message }})</strong>
      <br>
      <span>{{ transaction.suggest_name }}</span>
      <div v-if="transaction.tags && transaction.tags.length > 0" class="mt-1 flex flex-wrap gap-1">
        <Badge v-for="({ tag }, idx) in transaction.tags" :key="idx" variant="info">
          {{ tag }}
        </Badge>
      </div>
    </div>
    <div class="flex flex-col gap-2" v-if="transaction.yape_trans && transaction.yape_trans.length > 0">
      <template v-for="(item, index) in transaction.yape_trans" :key="index">
        <div
          class="me-2 flex items-center gap-2 rounded border border-ai/40 bg-ai/10 px-2.5 py-0.5 text-xs font-medium text-ai">
          <img v-lazy="{
            src: 'yape-icon.png',
            loading: 'yape-icon.png',
            error: 'yape-icon.png'
          }" class="h-6" alt="Icono de Yape anidado">
          <span v-tooltip="`${titleYape(item)}`">{{ item.detail_name }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import Badge from "@/components/Badge.vue";
import type { ITransaction } from "@/interfaces/ITransaction";
import { titleYape, titleFrequencyGeneral } from "@/utils/formatters";

defineProps<{
  transaction: ITransaction;
}>();
</script>
