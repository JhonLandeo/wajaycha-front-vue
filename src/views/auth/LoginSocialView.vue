<template>
  <h1 class="text-center">LoginSocial</h1>
  <div class="flex gap-5 items-center justify-center">
    <button @click="loginGoogle" class="border-2 border-black rounded-md p-2">
      Login with Google
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with Facebook
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with Twitter
    </button>
    <button @click="loginGithub" class="border-2 border-black rounded-md p-2">
      Login with Github
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with LinkedIn
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with Microsoft
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with Apple
    </button>
    <button class="border-2 border-black rounded-md p-2">
      Login with Amazon
    </button>
  </div>
</template>

<script lang="ts" setup>
import { GoogleAuthProvider, GithubAuthProvider, signInWithPopup, getAuth } from "firebase/auth";
const provider = new GoogleAuthProvider();
const auth = getAuth();
const loginGoogle = async () => {
  await signInWithPopup(auth, provider)
    .then((result) => {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        alert("Logged in with Google");
        console.log(result);
      }
    })
    .catch((error) => {
      alert("Error logging in with Google");
      console.log(error);
    });
};
const loginGithub = async () => {
  await signInWithPopup(auth, provider)
    .then((result) => {
      const credential = GithubAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        alert("Logged in with Github");
        console.log(result);
      }
    })
    .catch((error) => {
      alert("Error logging in with Github");
      console.log(error);
    });
};
</script>
