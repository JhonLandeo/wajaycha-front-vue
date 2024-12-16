import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from '@/App.vue'
import router from './router'

import { initializeApp } from "firebase/app";

import {Amplify} from 'aws-amplify';
import aws_exports from '@/aws-exports';
import VueCookies from 'vue-cookies';


Amplify.configure(aws_exports);
const firebaseConfig = {
    apiKey: "AIzaSyDUUb0yxilG84zHKxql8JnX_PHbZ_FHwc8",
    authDomain: "expenses-f5cb3.firebaseapp.com",
    projectId: "expenses-f5cb3",
    storageBucket: "expenses-f5cb3.firebasestorage.app",
    messagingSenderId: "709714605832",
    appId: "1:709714605832:web:4069f07bcb48be79e91ebd",
    measurementId: "G-XG6KP8YKD7"
  };
initializeApp(firebaseConfig);
const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(VueCookies, {
  expires: '1d'
})

app.mount('#app')
