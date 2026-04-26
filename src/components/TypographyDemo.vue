<script setup lang="ts">
/**
 * TypographyDemo.vue
 * 
 * Este componente demuestra el uso del sistema de Tipografía Fluida.
 * Los tamaños de fuente escalan automáticamente usando CSS clamp()
 * configurado en tailwind.config.js, eliminando la necesidad de
 * prefijos de breakpoint (sm:, md:, lg:) en el template.
 */
</script>

<template>
  <div class="max-w-4xl mx-auto p-6 md:p-12 bg-white dark:bg-neutral-900 rounded-3xl shadow-xl border border-gray-100 dark:border-neutral-800">
    <header class="mb-12 border-b border-gray-100 dark:border-neutral-800 pb-8">
      <h1>Sistema de Tipografía Fluida</h1>
      <p class="text-xl text-primary font-medium">Escalabilidad semántica sin ruido visual.</p>
    </header>

    <section class="space-y-10">
      <!-- Encabezados -->
      <article>
        <h2 class="text-primaryDark">Escala de Encabezados (h1 - h6)</h2>
        <div class="space-y-4 mt-6">
          <h1>Título de Nivel 1 (4xl)</h1>
          <h2>Título de Nivel 2 (3xl)</h2>
          <h3>Título de Nivel 3 (2xl)</h3>
          <h4>Título de Nivel 4 (xl)</h4>
          <h5>Título de Nivel 5 (lg)</h5>
          <h6>Título de Nivel 6 (base)</h6>
        </div>
      </article>

      <!-- Párrafos y Cuerpo -->
      <article>
        <h2>Cuerpo de Texto y Párrafos</h2>
        <div class="mt-6 space-y-6">
          <p>
            Este es un párrafo estándar (clase base). Utiliza un sistema de 
            <strong>Fluid Typography</strong> que ajusta su tamaño suavemente entre 
            320px y 1280px de ancho de pantalla. Fíjate cómo no necesitamos usar 
            clases como <code class="text-primary font-mono border px-1 rounded">sm:text-sm md:text-base</code>.
          </p>
          
          <p class="text-sm">
            Este es un texto pequeño (clase sm). Ideal para descripciones secundarias 
            o metadatos que requieren precisión pero no protagonismo.
          </p>

          <div class="p-4 bg-gray-50 dark:bg-neutral-800 rounded-2xl border-l-4 border-primary">
            <p class="mb-0 italic">
              "La simplicidad es la máxima sofisticación. Al usar clamp(), el navegador 
              se encarga del cálculo matemático por nosotros."
            </p>
          </div>
        </div>
      </article>

      <!-- Utilidades Especiales -->
      <article>
        <h2>Utilidades y Casos de Uso</h2>
        <div class="mt-6 flex flex-wrap gap-4">
          <div class="flex flex-col p-4 border border-dashed border-gray-200 dark:border-neutral-700 rounded-xl">
            <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400 opacity-50 mb-1">Monto Total</span>
            <span class="text-3xl font-black text-gray-900 dark:text-white">$4,250.00</span>
          </div>

          <div class="flex flex-col p-4 border border-dashed border-gray-200 dark:border-neutral-700 rounded-xl">
            <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400 opacity-50 mb-1">Estatus del Sistema</span>
            <span class="text-lg font-bold text-green-500 flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              Operativo
            </span>
          </div>
        </div>
      </article>
    </section>

    <footer class="mt-16 pt-8 border-t border-gray-100 dark:border-neutral-800 text-center">
      <small>Configuración de Arquitectura Frontend para Wajaycha.</small>
    </footer>
  </div>
</template>

<style scoped>
/* No se requiere CSS adicional, todo se maneja por Tailwind o la capa base global */
</style>
