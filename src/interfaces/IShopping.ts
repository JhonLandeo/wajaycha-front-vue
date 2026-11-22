/**
 * Shapes of the `shopping/*` endpoints.
 *
 * Mirrors the API verbatim, snake_case included: the relationship with the
 * backend is conformist, so the shape is adapted at the repository boundary and
 * nowhere else.
 *
 * Every price field is optional or nullable on purpose. The frontend deploys
 * without a CI gate and may reach production before the backend that sends
 * these fields, so an absent key has to read the same as a null one.
 */

/** The canonical units of the catalogue. The API has no endpoint that lists them. */
export type ShoppingUnit = 'kg' | 'g' | 'l' | 'ml' | 'unidad' | 'atado' | 'paquete';

export type AcquisitionSource = 'purchased' | 'gift' | 'harvested';

export interface IProduct {
    id: number;
    /** `null` for the shared catalogue; the owner's id for a product they created. */
    user_id: number | null;
    /** `null` for user-created products: no price source maps them. */
    slug: string | null;
    name: string;
    unit: ShoppingUnit;
    is_active: boolean;
}

export interface IProductPayload {
    name: string;
    unit: ShoppingUnit;
}

/**
 * Eloquent `decimal:3` casts travel as strings (`"1.500"`), and the `date`
 * cast travels as an ISO datetime at UTC midnight (`"2026-10-12T00:00:00.000000Z"`),
 * not as `YYYY-MM-DD`. Both are read through the helpers in `shoppingFormat`.
 */
export interface IPantryItem {
    id: number;
    user_id: number;
    product_id: number;
    quantity: string | number;
    unit: ShoppingUnit;
    acquisition_source: AcquisitionSource;
    acquired_on: string | null;
    expires_on: string | null;
    note: string | null;
    /** Present on the list, absent on the create and update answers. */
    product?: IProduct | null;
}

export interface IPantryItemPayload {
    product_id: number;
    quantity: number;
    unit: ShoppingUnit;
    acquisition_source: AcquisitionSource;
    acquired_on?: string;
    expires_on?: string | null;
    note?: string | null;
}

export interface IConsumptionHabit {
    id: number;
    user_id: number;
    product_id: number;
    weekly_quantity: string | number;
    unit: ShoppingUnit;
    is_active: boolean;
    /** Present on the list, absent on the create and update answers. */
    product?: IProduct | null;
}

export interface IConsumptionHabitPayload {
    product_id: number;
    weekly_quantity: number;
    unit: ShoppingUnit;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner';

/** Papel de la receta dentro de una comida (ADR-0021). */
export type RecipeCourse = 'main' | 'drink' | 'side';

/** Equipamiento de cocina que una receta necesita o el usuario declara tener (ADR-0022). */
export type KitchenEquipment = 'stove' | 'oven' | 'blender' | 'pressure_cooker' | 'microwave' | 'no_cook';

/** Origen de la receta (ADR-0023). */
export type RecipeOrigin = 'catalog' | 'user' | 'ai';

/** Valores aproximados por porción o por entrada (ADR-0031). */
export interface INutrition {
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_complete: boolean;
  missing: string[];
}

/** Cocina de la receta (ADR-0028). */
export type RecipeCuisine = 'peruvian' | 'international';

/** Perfil de alimentación (ADR-0024). */
export type DietProfile = 'balanced' | 'vegetarian' | 'vegan' | 'high_protein' | 'light';

/** Etiquetas de dieta por receta (ADR-0024). */
export type DietTag = 'vegetarian' | 'vegan' | 'high_protein' | 'light';

/** Criterio de la sugerencia semanal (ADR-0020). */
export type MenuStrategy = 'balanced' | 'use_pantry' | 'save_money';

export interface IMenuChatOperationSwapRecipe {
    op: 'swap_recipe';
    date: string;
    meal: MealType;
    recipe_id: number;
}

export interface IMenuChatOperationCookServings {
    op: 'set_cook_servings';
    date: string;
    meal: MealType;
    cook_servings: number;
}

export interface IMenuChatOperationEatOut {
    op: 'mark_eat_out';
    date: string;
    meal: MealType;
}

export interface IMenuChatOperationClearDay {
    op: 'clear_day';
    date: string;
}

export interface IMenuChatOperationRegenerateDay {
    op: 'regenerate_day';
    date: string;
}

export type IMenuChatOperation =
    | IMenuChatOperationSwapRecipe
    | IMenuChatOperationCookServings
    | IMenuChatOperationEatOut
    | IMenuChatOperationClearDay
    | IMenuChatOperationRegenerateDay;

export interface IMenuChatMessage {
    id: number;
    role: 'user' | 'assistant';
    content: string;
    operations: IMenuChatOperation[];
    created_at: string | null;
}

export interface IMenuChatHistory {
    week_start: string;
    messages: IMenuChatMessage[];
}

/** Un turno: la IA propone operaciones, pero nada se aplica hasta confirmar. */
export interface IMenuChatReply {
    reply: string;
    operations: IMenuChatOperation[];
    preview: string[];
    source: 'ai' | 'fallback';
}

export interface IMenuChatApplied {
    applied: IMenuChatOperation[];
}

export interface IRecipeIngredient {
    id?: number;
    product_id: number;
    product_name?: string | null;
    quantity: number;
    unit: ShoppingUnit;
    is_optional: boolean;
}

export interface IRecipe {
    id: number;
    name: string;
    base_servings: number;
    meal_types: MealType[];
    prep_minutes: number | null;
    instructions: string | null;
    image_url?: string | null;
    is_active: boolean;
    is_enabled?: boolean;
    is_global: boolean;
    course?: RecipeCourse;
    course_label?: string;
    origin?: RecipeOrigin;
    origin_label?: string;
    cuisine?: RecipeCuisine;
    cuisine_label?: string;
    required_equipment?: KitchenEquipment[];
    diet_tags?: DietTag[];
    nutrition?: INutrition;
    ingredients: IRecipeIngredient[];
}

export interface IMealPlanSettings {
    household_size: number;
    meal_types: MealType[];
    plan_weekdays: number[];
    excluded_terms: string[];
    max_prep_minutes: number | null;
    /** Ausente en respuestas antiguas del backend; se lee como `balanced`. */
    menu_strategy?: MenuStrategy;
    menu_strategy_label?: string;
    /** NULL = sin restricción; [] = no tengo equipamiento. */
    available_equipment?: KitchenEquipment[] | null;
    diet_profile?: DietProfile;
    diet_profile_label?: string;
    new_recipes_per_week?: number;
    daily_calorie_target?: number | null;
    dinner_carb_limit_g?: number | null;
    dinner_max_prep_minutes?: number | null;
    dinner_calorie_limit?: number | null;
    consider_pantry_in_ai_recipes?: boolean;
}

export interface IMealPlanRecipeSummary {
    id: number;
    name: string;
    base_servings: number;
    prep_minutes: number | null;
    meal_types: MealType[];
    course?: RecipeCourse;
    course_label?: string;
    origin?: RecipeOrigin;
    origin_label?: string;
    cuisine?: RecipeCuisine;
    cuisine_label?: string;
    required_equipment?: KitchenEquipment[];
    diet_tags?: DietTag[];
    nutrition?: INutrition;
    image_url?: string | null;
    instructions?: string | null;
    ingredients?: IRecipeIngredient[];
}

export interface IMealPlanEntry {
    id: number;
    plan_date: string;
    meal_type: MealType;
    meal_type_label: string;
    kind: 'recipe' | 'leftover' | 'eat_out' | 'free';
    kind_label: string;
    status: 'planned' | 'cooked' | 'leftover' | 'ate_out' | 'skipped';
    status_label: string;
    recipe_id: number | null;
    recipe: IMealPlanRecipeSummary | null;
    drink_recipe_id: number | null;
    drink_recipe: IMealPlanRecipeSummary | null;
    servings: number;
    cook_servings: number;
    leftover_of_entry_id: number | null;
    leftover_from: {
        id: number;
        plan_date: string;
        meal_type: MealType;
        recipe_name: string | null;
    } | null;
    rescheduled_from?: {
        id: number;
        plan_date: string;
        meal_type: MealType;
        recipe_name: string | null;
    } | null;
    nutrition?: INutrition;
    notes: string | null;
}

export interface IMealPlan {
    week: { starts_on: string; ends_on: string };
    settings: IMealPlanSettings;
    entries: IMealPlanEntry[];
    /** Comidas de los últimos días que no se cocinaron y aún no se reprogramaron. */
    pending?: IMealPlanEntry[];
}

/** Una comida anterior con porciones cocinadas que aún no se consumieron. */
export interface IMealPlanLeftoverSource {
    id: number;
    plan_date: string;
    meal_type: MealType;
    meal_type_label: string;
    recipe_name: string | null;
    available_servings: number;
}

export interface IMealPlanEntryPayload {
    plan_date: string;
    meal_type: MealType;
    kind: 'recipe' | 'leftover' | 'eat_out' | 'free';
    status?: 'planned' | 'cooked' | 'leftover' | 'ate_out' | 'skipped';
    recipe_id?: number | null;
    drink_recipe_id?: number | null;
    servings: number;
    cook_servings?: number;
    leftover_of_entry_id?: number | null;
    notes?: string | null;
}

export interface IMenuSpending {
    week_start: string;
    week_end: string;
    planned_cost: number | null;
    actual_spent: number | null;
    difference: number | null;
    priced_lines: number;
    unpriced_lines: number;
    is_partial: boolean;
    weekly_target: number | null;
    monthly_amount: number | null;
    monthly_spent: number | null;
    available: number | null;
}

export interface IMealPlanSettingsPayload {
    household_size: number;
    meal_types: MealType[];
    plan_weekdays: number[];
    excluded_terms: string[];
    max_prep_minutes: number | null;
    menu_strategy?: MenuStrategy;
    available_equipment?: KitchenEquipment[] | null;
    diet_profile?: DietProfile;
    new_recipes_per_week?: number;
    daily_calorie_target?: number | null;
    dinner_carb_limit_g?: number | null;
    dinner_max_prep_minutes?: number | null;
    dinner_calorie_limit?: number | null;
    consider_pantry_in_ai_recipes?: boolean;
}

/** Un turno de chat que ajusta la propuesta del preview (ADR-0032). */
export interface IPreviewMenuChatReply {
  reply: string;
  operations: IMenuChatOperation[];
  preview: string[];
  entries: IMealPlanEntry[];
  source: 'ai' | 'fallback';
}

export interface IRecipeDraft {
    name: string;
    base_servings: number;
    meal_types: MealType[];
    course: RecipeCourse;
    prep_minutes: number | null;
    required_equipment: KitchenEquipment[];
    diet_tags: DietTag[];
    instructions: string;
    ingredients: IRecipeIngredient[];
}

export interface IRecipePayload {
    name: string;
    base_servings: number;
    meal_types: MealType[];
    course?: RecipeCourse;
    origin?: 'user' | 'ai';
    cuisine?: RecipeCuisine;
    required_equipment?: KitchenEquipment[];
    diet_tags?: DietTag[];
    prep_minutes: number | null;
    instructions: string | null;
    image_url?: string | null;
    ingredients: {
        product_id: number;
        quantity: number;
        unit: ShoppingUnit;
        is_optional: boolean;
    }[];
}

export type CeilingState = 'unlinked' | 'unbudgeted' | 'set';

/** Categoría dentro del alcance del presupuesto de comida. */
export interface IFoodBudgetCategory {
    id: number;
    name: string;
    parent_id: number | null;
    monthly_budget: number;
}

/** Answer of GET and PUT `shopping/food-budget`. */
export interface IFoodBudget {
    configured: boolean;
    monthly_amount: number | null;
    spent: number;
    available: number;
    is_exceeded: boolean;
    overspend: number;
    shopping_day: number;
    shopping_days_remaining: number;
    weekly_target: number | null;
    suggested_amount: number;
    primary_category_id: number | null;
    category_name: string | null;
    category_ids: number[];
    categories: IFoodBudgetCategory[];
}

export interface IFoodBudgetPayload {
    monthly_amount: number;
    shopping_day: number;
    category_ids: number[];
}

/** Answer of GET and PUT `shopping/grocery-budget-link`. */
export interface IGroceryBudgetLink {
    ceiling_state: CeilingState;
    resolution: string | null;
    resolved_by: string | null;
    category_id: number | null;
    category_name: string | null;
    amount: number | null;
    spent: number | null;
    budget_period: string | null;
}

export type PriceState = 'fresh' | 'stale' | 'unknown';
export type PriceBasis = 'measured' | 'equivalence';

export interface IPriceAlternative {
    source: string;
    source_label: string;
    unit_price: number;
    state: PriceState;
    basis: PriceBasis;
    period_start: string;
    period_end: string;
    attribution: string;
}

/**
 * `null` (or an absent key) means the backend had no price context, which is
 * not the same as `state: 'unknown'`: the first renders the line as it was
 * before prices existed, the second says "sin precio".
 */
export interface ILinePrice {
    state: PriceState;
    unit_price?: number | null;
    estimated_cost?: number | null;
    basis?: PriceBasis | null;
    source?: string | null;
    source_label?: string | null;
    period_start?: string | null;
    period_end?: string | null;
    attribution?: string | null;
    alternatives?: IPriceAlternative[];
}

export type TrendDirection = 'up' | 'down' | 'flat';

/** Informational only: it never prices a line. */
export interface IWholesaleTrend {
    direction: TrendDirection;
    change_pct: number;
    source: string;
    as_of: string;
}

export interface IPlanLine {
    product_id: number;
    product_name: string;
    unit: ShoppingUnit;
    needed_quantity: number;
    available_quantity: number;
    expired_quantity: number;
    unmatched_unit_quantity: number;
    to_buy_quantity: number;
    has_unit_mismatch: boolean;
    soonest_expiry_on: string | null;
    price?: ILinePrice | null;
    wholesale_trend?: IWholesaleTrend | null;
    /** Persisted per week by the unified list (ADR-0048 D5). */
    checked?: boolean;
}

/** A covered product carries no price by contract. */
export interface ICoveredLine {
    product_id: number;
    product_name: string;
    unit: ShoppingUnit;
    needed_quantity: number;
    available_quantity: number;
}

export interface ICeilingReading {
    category_id: number;
    category_name: string;
    amount: number;
    spent: number;
    remaining: number;
    is_exceeded: boolean;
    overspend: number;
    budget_period: string;
    window_starts_at: string;
    window_ends_at: string;
}

export interface ICeilingComparison {
    remaining: number;
    remaining_after_estimate: number;
    would_exceed: boolean;
}

export interface IPlanEstimate {
    /** `null` when lines exist but none is priced; `0` for an empty list. */
    total: number | null;
    priced_lines: number;
    unpriced_lines: number;
    is_partial: boolean;
    /** A lower bound on spend whenever `is_partial` is true. */
    ceiling_comparison?: ICeilingComparison | null;
}

export interface IWeeklyPlan {
    week: { starts_on: string; ends_on: string };
    lines: IPlanLine[];
    covered: ICoveredLine[];
    ceiling_state: CeilingState;
    ceiling_resolution: string | null;
    ceiling: ICeilingReading | null;
    estimate?: IPlanEstimate | null;
}

/** Laravel validation envelope of a 422. */
export interface IValidationErrors {
    message?: string;
    errors?: Record<string, string[]>;
}
