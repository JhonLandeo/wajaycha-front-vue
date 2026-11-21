<template>
  <div class="space-y-5">
    <div>
      <p class="text-sm font-semibold text-ink-soft">Cocina</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button v-for="option in CUISINE_OPTIONS" :key="option.value" type="button" size="sm"
          :variant="cuisine === option.value ? 'soft' : 'outline'"
          :pressed="cuisine === option.value" @click="emit('update:cuisine', option.value)">
          {{ option.label }}
        </Button>
      </div>
    </div>

    <div>
      <p class="text-sm font-semibold text-ink-soft">Tipo</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button v-for="option in COURSE_OPTIONS" :key="option.value" type="button" size="sm"
          :variant="course === option.value ? 'soft' : 'outline'"
          :pressed="course === option.value" @click="emit('update:course', option.value)">
          {{ option.label }}
        </Button>
      </div>
    </div>

    <div>
      <p class="text-sm font-semibold text-ink-soft">Equipamiento</p>
      <p class="text-xs text-ink-muted">
        Solo se ofrecerá si tienes este equipamiento.
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button v-for="option in EQUIPMENT_OPTIONS" :key="option.value" type="button" size="sm"
          :variant="equipment.includes(option.value) ? 'soft' : 'outline'"
          :pressed="equipment.includes(option.value)" @click="emit('toggle-equipment', option.value)">
          {{ option.label }}
        </Button>
      </div>
    </div>

    <div>
      <p class="text-sm font-semibold text-ink-soft">Dieta</p>
      <p class="text-xs text-ink-muted">
        Vegetariano y vegano filtran; alto en proteína y ligero priorizan.
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button v-for="tag in DIET_TAGS" :key="tag.value" type="button" size="sm"
          :variant="dietTags.includes(tag.value) ? 'soft' : 'outline'"
          :pressed="dietTags.includes(tag.value)" @click="emit('toggle-diet', tag.value)">
          {{ tag.label }}
        </Button>
      </div>
    </div>

    <div>
      <p class="text-sm font-semibold text-ink-soft">Comidas</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button v-for="meal in MEAL_OPTIONS" :key="meal.value" type="button" size="sm"
          :variant="mealTypes.includes(meal.value) ? 'soft' : 'outline'"
          :pressed="mealTypes.includes(meal.value)" @click="emit('toggle-meal', meal.value)">
          {{ meal.label }}
        </Button>
      </div>
      <p v-if="mealTypesError" class="mt-1 text-xs text-danger">{{ mealTypesError }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import Button from "@/components/Button.vue";
import type {
  DietTag,
  KitchenEquipment,
  MealType,
  RecipeCourse,
  RecipeCuisine,
} from "@/interfaces/IShopping";

defineProps<{
  cuisine: RecipeCuisine;
  course: RecipeCourse;
  equipment: KitchenEquipment[];
  dietTags: DietTag[];
  mealTypes: MealType[];
  mealTypesError?: string;
}>();

const emit = defineEmits<{
  "update:cuisine": [value: RecipeCuisine];
  "update:course": [value: RecipeCourse];
  "toggle-equipment": [value: KitchenEquipment];
  "toggle-diet": [value: DietTag];
  "toggle-meal": [value: MealType];
}>();

const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: "breakfast", label: "Desayuno" },
  { value: "lunch", label: "Almuerzo" },
  { value: "dinner", label: "Cena" },
];

const COURSE_OPTIONS: { value: RecipeCourse; label: string }[] = [
  { value: "main", label: "Plato principal" },
  { value: "drink", label: "Bebida" },
  { value: "side", label: "Acompañamiento" },
];

const CUISINE_OPTIONS: { value: RecipeCuisine; label: string }[] = [
  { value: "peruvian", label: "Peruana" },
  { value: "international", label: "Internacional" },
];

const DIET_TAGS: { value: DietTag; label: string }[] = [
  { value: "vegetarian", label: "Vegetariano" },
  { value: "vegan", label: "Vegano" },
  { value: "high_protein", label: "Alto en proteína" },
  { value: "light", label: "Ligero" },
];

const EQUIPMENT_OPTIONS: { value: KitchenEquipment; label: string }[] = [
  { value: "stove", label: "Cocina" },
  { value: "oven", label: "Horno" },
  { value: "blender", label: "Licuadora" },
  { value: "pressure_cooker", label: "Olla a presión" },
  { value: "microwave", label: "Microondas" },
  { value: "no_cook", label: "Sin cocción" },
];
</script>
