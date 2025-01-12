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

</ul>
</template>

<script setup>
import { reactive, ref } from 'vue';


const objeto = ref({
  name: 'jhon'
})


let state = reactive({ count: 0 })

// la referencia anterior ({ count: 0 }) ya no es seguida
// (¡se ha perdido la conexión de reactividad!)
state =reactive( { count: 10 }); 

const count = ref(0)

</script>
