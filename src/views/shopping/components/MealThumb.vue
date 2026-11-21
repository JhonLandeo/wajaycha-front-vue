<template>
  <span v-if="showImage" :class="[sizeClass, toneClass, frameClass]" class="inline-flex shrink-0 overflow-hidden">
    <img :src="imageUrl!" :alt="alt" loading="lazy" class="h-full w-full object-cover" @error="imageFailed = true" />
  </span>
  <span v-else role="img" :aria-label="alt" :class="[sizeClass, toneClass, frameClass, muted ? 'opacity-50 grayscale' : '']"
    class="inline-flex shrink-0 items-center justify-center">
    <span aria-hidden="true">{{ emoji }}</span>
  </span>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import type { MealType } from '@/interfaces/IShopping';

type MealKind = 'recipe' | 'leftover' | 'eat_out' | 'free' | null;

const props = withDefaults(defineProps<{
  meal: MealType;
  title?: string | null;
  kind?: MealKind;
  imageUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  muted?: boolean;
  flat?: boolean;
}>(), {
  title: null,
  kind: null,
  imageUrl: null,
  size: 'sm',
  muted: false,
  flat: false
});

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'desayuno',
  lunch: 'almuerzo',
  dinner: 'cena'
};

const MEAL_FALLBACK: Record<MealType, string> = {
  breakfast: '🥣',
  lunch: '🍛',
  dinner: '🍲'
};

const FOOD_HINTS: ReadonlyArray<[RegExp, string]> = [
  [/huevo|tortilla|omelet/, '🍳'],
  [/pollo|pavo/, '🍗'],
  [/pescado|atun|marisco|ceviche|jurel|bonito/, '🐟'],
  [/carne|res|cerdo|bife|lomo|chicharron/, '🥩'],
  [/sopa|crema|caldo|menestr|aguadito/, '🍲'],
  [/ensalada|verduras|vegetal|brocoli/, '🥗'],
  [/pasta|fideo|tallarin|spaghetti|lasana/, '🍝'],
  [/arroz|quinua|quinoa|trigo/, '🍚'],
  [/pan|tostada|sandwich|arepa/, '🍞'],
  [/avena|yogur|granola|cereal|muesli/, '🥣'],
  [/fruta|platano|manzana|papaya|naranja|fresa|mango/, '🍎'],
  [/cafe|infusion/, '☕'],
  [/jugo|batido|limonada|chicha/, '🥤'],
  [/papa|papas|camote/, '🥔'],
  [/taco|wrap|burrito/, '🌯'],
  [/postre|torta|galleta|queque/, '🍰']
];

const SIZES = {
  xs: 'h-7 w-7 rounded-lg text-sm',
  sm: 'h-9 w-9 rounded-xl text-lg',
  md: 'h-12 w-12 rounded-2xl text-2xl',
  lg: 'h-44 w-full rounded-none text-5xl'
};

const TONES: Record<MealType, string> = {
  breakfast: 'bg-gradient-to-br from-warning/20 to-warning/10 from-warning/20 to-warning/10',
  lunch: 'bg-gradient-to-br from-success/20 to-success/10 from-success/20 to-success/10',
  dinner: 'bg-gradient-to-br from-info/20 to-info/10 from-info/20 to-info/10'
};

const imageFailed = ref(false);

watch(() => props.imageUrl, () => {
  imageFailed.value = false;
});

const showImage = computed(() => Boolean(props.imageUrl) && !imageFailed.value);
const sizeClass = computed(() => SIZES[props.size]);
const toneClass = computed(() => TONES[props.meal]);
const frameClass = computed(() =>
  props.flat ? '' : 'border border-white/60 ring-1 ring-black/5 border-line ring-line/30'
);

const emoji = computed(() => {
  if (props.kind === 'leftover') return '🍱';
  if (props.kind === 'eat_out') return '🍽️';
  if (props.kind === 'free') return '🥗';

  const text = (props.title ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const match = FOOD_HINTS.find(([pattern]) => pattern.test(text));

  return match?.[1] ?? MEAL_FALLBACK[props.meal];
});

const alt = computed(() => {
  const label = props.title ?? MEAL_LABELS[props.meal];

  return showImage.value ? `Foto de ${label}` : `Ilustración de ${label}`;
});
</script>
