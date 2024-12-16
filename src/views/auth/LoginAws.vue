<template>
  <authenticator class="mt-10">
    <template v-slot="{ user, signOut }">
      <div v-if="user">
        <h2>Welcome, {{ user.username }}!</h2>
        <button @click="signOut">Sign Out</button>
      </div>
      <div v-else>
        <h2>Welcome, guest!</h2>
        <button @click="signOut">Sign Out</button>
      </div>
    </template>
  </authenticator>
</template>

<script lang="ts" setup>
import { Authenticator } from "@aws-amplify/ui-vue";
import "@aws-amplify/ui-vue/styles.css";
</script>