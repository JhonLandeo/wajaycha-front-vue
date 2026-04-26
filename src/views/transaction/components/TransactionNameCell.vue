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
      <span v-if="transaction.frequency > 1 && (transaction.category_id == null || transaction.category_id === undefined)"
        class="bg-orange-100 text-orange-800 text-[10px] font-bold me-2 px-1.5 py-0.5 rounded-full border border-orange-400">
        {{ transaction.frequency }}
      </span>
      <span v-if="transaction.frequency_general" class="text-green-800 font-bold underline"
        v-tooltip="`${titleFrequencyGeneral(transaction.frequency_general, transaction.source_type)}`">
        {{ transaction.detail_name }}
      </span>
      <span v-else>
        {{ transaction.detail_name }}
      </span>
      <span v-if="transaction.is_manual"
        class="ml-2 bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-indigo-200">
        MANUAL
      </span>
      <strong v-if="transaction.message"> ({{ transaction.message }})</strong>
      <br>
      <span>{{ transaction.suggest_name }}</span>
      <div class="flex gap-1 flex-wrap mt-1" v-if="transaction.tags && transaction.tags.length > 0">
        <span v-for="({ tag }, idx) in transaction.tags" :key="idx"
          class="bg-blue-200 border border-blue-500 text-blue-900 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest">
          {{ tag }}
        </span>
      </div>
    </div>
    <div class="flex flex-col gap-2" v-if="transaction.yape_trans && transaction.yape_trans.length > 0">
      <template v-for="(item, index) in transaction.yape_trans" :key="index">
        <div
          class="bg-purple-100 text-purple-800 text-xs font-medium me-2 px-2.5 py-0.5 rounded border border-purple-400 flex items-center gap-2">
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
import type { ITransaction } from "@/interfaces/ITransaction";
import { titleYape, titleFrequencyGeneral } from "@/utils/formatters";

defineProps<{
  transaction: ITransaction;
}>();
</script>
