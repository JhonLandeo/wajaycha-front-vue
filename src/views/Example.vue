<template>
  <div>
    <span>{{ objeto }}</span>
    <button @click="objeto.name = 'percy'">Click</button>
  </div>
  <div>
    <span>{{ state }}</span>
    <button @click="state.count += 1">Click</button>
  </div>
  <div>
    <span>{{ count + 1 }}</span>
  </div>
  <ul>
  <li v-for="value of myObject">
    {{ value }}
  </li>
</ul>
</template>

<script setup>
import { reactive, ref } from 'vue';


const objeto = ref({
  name: 'jhon'
})
const modificar = () => {
  objeto.value.name = 'percy'
}

let state = reactive({ count: 0 })

// la referencia anterior ({ count: 0 }) ya no es seguida
// (¡se ha perdido la conexión de reactividad!)
state =reactive( { count: 10 }); 

const count = ref(0)
const object = { id: ref(1) }
const myObject = ref({
  title: 'Cómo hacer listas en Vue',
  author: 'Jane Doe',
  publishedAt: '2016-04-10'
})
</script>
