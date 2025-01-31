<template>
  <section class="bg-white dark:bg-dark">
    <div class="flex items-center justify-center w-screen">
      <div class="w-3/5 md:w-4/5 h-screen relative before hidden lg:flex">
        <img
          src="@/assets/images/png/bg-register.png"
          alt="wajaychay"
          class="object-cover w-full h-full"
        />
        <div
          class="block absolute bottom-20 xl:left-20 left-10 max-w-[40vh] xl:max-w-[70vh] text-white"
        >
          <h2 class="text-[5vh] xl:text-[6vh] relative leading-[7vh]">
            Your financial concerns matter to us
          </h2>
          <span class="w-full h-[3px] my-5 bg-white flex"></span>
          <div class="flex items-center">
            <strong
              class="px-3 py-2 rounded-lg bg-secondary text-primary uppercase text-[3vh] shadow-lg mr-4 flex"
              >W</strong
            >
            <div class="flex flex-col">
              <h1 class="text-[3vh] font-bold uppercase">wajaychay</h1>
              <span class="text-lg text-[2vh]"
                >Your <b>trusted</b> financial tracker</span
              >
            </div>
          </div>
        </div>
      </div>
      <div
        class="md:w-3/5 lg:w-2/5 sm:w-4/5 w-full flex h-screen justify-center items-center justify-center px-10 sm:px-5"
      >
        <!-- <div
          class="w-full bg-white rounded-lg shadow dark:border md:mt-0 sm:max-w-md xl:p-0"
        > -->
        <div class="lg:p-6 p-10 w-full h-auto lg:max-w-md">
          <div class="mb-14">
            <strong
              class="px-3 py-2 rounded-lg bg-secondary text-primary uppercase text-2xl shadow-lg"
              >W</strong
            >
            <span
              class="text-xl font-bold leading-tight tracking-tight text-primary md:text-3xl dark:text-white ml-3 tesxt-shadow"
            >
              Sign up to your account
            </span>
          </div>
          <!-- form data -->
          <form class="space-y-4 md:space-y-6" action="#">
            <div>
              <label
                for="name"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Name *</label
              >
              <input
                type="text"
                name="name"
                id="name"
                class="form-input"
                placeholder="John Doe"
                v-model="name"
              />
            </div>
            <div>
              <label
                for="Last-name"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Last Name *</label
              >
              <input
                type="text"
                name="LastName"
                id="Last-name"
                class="form-input"
                placeholder="John Doe"
                v-model="LastName"
              />
            </div>
            <div>
              <label
                for="email"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Email *</label
              >
              <input
                type="email"
                name="email"
                id="email"
                class="form-input"
                placeholder="name@company.com"
                v-model="email"
              />
            </div>
            <div>
              <label
                for="password"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Password *</label
              >
              <div class="flex relative">
                <input
                  :type="showPassword ? 'text' : 'password'"
                  name="password"
                  id="password"
                  placeholder="••••••••"
                  class="form-input"
                  v-model="password"
                />
                <button
                  type="button"
                  class="absolute right-0 top-0 mt-[10px] mr-2"
                  aria-label="Show password"
                  @click="showPassword = !showPassword"
                >
                  <v-icon
                    :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"
                  ></v-icon>
                </button>
              </div>
            </div>
            <div>
              <label
                for="password"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Confirm Password *</label
              >
              <div class="flex relative">
                <input
                  :type="showPassword ? 'text' : 'password'"
                  name="password"
                  id="password"
                  placeholder="••••••••"
                  class="form-input"
                  v-model="password_confirmation"
                />
                <button
                  type="button"
                  class="absolute right-0 top-0 mt-[10px] mr-2"
                  aria-label="Show password"
                  @click="showPassword = !showPassword"
                >
                  <v-icon
                    :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"
                  ></v-icon>
                </button>
              </div>
            </div>
            <button
              type="submit"
              class="w-full bg-primary border border-primary font-bold rounded-lg py-2 text-white transition-all duration-800 hover:shadow-xl hover:bg-primaryDark"
              @click.prevent="authUser"
            >
              Sign up
            </button>
          </form>
          <!-- sign up -->
          <div
            class="mt-20 text-sm font-normal text-gray-500 dark:text-gray-400 inline-flex justify-center items-center w-full"
          >
            Do have an account?
            <router-link
              :to="{ name: 'login' }"
              class="font-medium text-blue-400 hover:underline dark:text-primary-500 ml-2"
              >Sign in</router-link
            >
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
<script lang="ts" setup>
import { ref } from "vue";
import AuthRepository from "@/repositories/AuthRepository";
import router from "@/router";

const LastName = ref<string>("");
const email = ref("");
const password = ref("");
const name = ref("");
const password_confirmation = ref("");

const authUser = async () => {
  const response = await AuthRepository.signUpUser(
    email.value,
    password.value,
    name.value,
    password_confirmation.value
  );
  if (response) {
    router.push({ name: "dashboard" });
  }
};
const showPassword = ref<boolean>(false);
</script>
<style lang="css" scoped>
.before::before {
  content: "";
  position: absolute;
  top: 0px;
  left: 0px;
  width: 100%;
  height: 100vh;
  background: rgb(46, 204, 113);
  background: -moz-linear-gradient(
    0deg,
    rgba(46, 204, 113, 1) 0%,
    rgba(46, 204, 113, 1) 30%,
    rgba(175, 243, 204, 0.458420868347339) 100%
  );
  background: -webkit-linear-gradient(
    0deg,
    rgba(46, 204, 113, 1) 0%,
    rgba(46, 204, 113, 1) 30%,
    rgba(175, 243, 204, 0.458420868347339) 100%
  );
  background: linear-gradient(
    0deg,
    rgba(46, 204, 113, 1) 0%,
    rgba(46, 204, 113, 1) 30%,
    rgba(175, 243, 204, 0.458420868347339) 100%
  );
  filter: progid:DXImageTransform.Microsoft.gradient(startColorstr="#2ecc71", endColorstr="#aff3cc", GradientType=1);
}

.text-shadow {
  filter: drop-shadow(0px 4px 4px rgba(0, 0, 2, 0.25));
}

.with-line {
  @apply before:absolute before:content-[''] before:w-[40%] before:h-[2px] before:bg-gray-300 before:left-0 after:absolute after:content-[''] after:w-[40%] after:h-[2px] after:bg-gray-300 after:right-0;
}
</style>
