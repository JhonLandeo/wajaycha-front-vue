<template>
      <Modal v-if="modal" @close="modal = false" :title="'Crear categoría'" @ok="createOrUpdateCategory">
        <template #body>
          <form class="mx-auto">
            <label for="email-address-icon"
              class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>

            <input v-model="name" type="text"
              class="form-input"
              placeholder="Fijo" />
          </form>
        </template>
      </Modal>
</template>
<script setup>
</script>