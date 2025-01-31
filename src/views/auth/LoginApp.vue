<template>
  <section class="bg-white dark:bg-dark">
    <div class="flex items-center justify-center w-screen">
      <div class="w-3/5 md:w-4/5 h-screen relative before hidden lg:flex">
        <img
          src="@/assets/images/png/bg-login.png"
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
          <h1 class="uppercase text-[3vh] font-bold">
            <strong
              class="px-3 py-2 rounded-lg bg-secondary text-primary uppercase text-2xl shadow-lg mr-2"
              >W</strong
            >wajaychay
          </h1>
          <span class="text-2xl">Your <b>trusted</b> financial tracker</span>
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
              Sign in to your account
            </span>
          </div>
          <form class="space-y-4 md:space-y-6" action="#">
            <div>
              <label
                for="email"
                class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
                >Email</label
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
                >Password</label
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
                  class="absolute right-0 top-0 mt-2 mr-2"
                  aria-label="Show password"
                  @click="showPassword = !showPassword"
                >
                  <svg
                    class="w-6 h-6 text-gray-400 dark:text-gray-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15.5 9.5C14.5 8.5 13.5 8 12 8C10.5 8 9.5 8.5 8.5 9.5M12 8C9.33 8 7.5 9.83 7.5 12C7.5 12.5 7.5 13 7.7 13.5M12 8C14.67 8 16.5 9.83 16.5 12C16.5 12.5 16.5 13 16.3 13.5M12 16C10.5 16 9.5 15.5 8.5 14.5M12 16C13.5 16 14.5 15.5 15.5 14.5"
                    ></path>
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 20C15.5 20 19 18.5 21 16C19 13.5 15.5 12 12 12C8.5 12 5 13.5 3 16C5 18.5 8.5 20 12 20Z"
                    ></path>
                  </svg>
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <div class="flex items-start">
                <div class="flex items-center h-5">
                  <input
                    id="remember"
                    aria-describedby="remember"
                    type="checkbox"
                    class="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-primary-300 dark:bg-gray-700 dark:border-gray-600 dark:focus:ring-primary-600 dark:ring-offset-gray-800"
                  />
                </div>
                <div class="ml-3 text-sm">
                  <label for="remember" class="text-gray-500 dark:text-gray-300"
                    >Remember me</label
                  >
                </div>
              </div>
              <a
                href="#"
                class="text-sm font-medium text-blue-500 hover:underline"
                >Forgot password?</a
              >
            </div>
            <button
              type="submit"
              class="w-full bg-primary border border-primary font-bold rounded-lg py-2 text-white transition-all duration-800 hover:shadow-xl"
              @click.prevent="authUser"
            >
              Sign in
            </button>
          </form>
          <!-- others auth -->
          <div
            class="my-6 w-full flex justify-center items-center font-bold text-2xl with-line text-gray-300 relative"
          >
            O
          </div>
          <div class="flex flex-wrap justify-center items-center mt-5">
            <!-- facebook -->
            <button
              class="px-3 py-2 rounded-lg border transition-all hover:shadow-lg mx-1 my-1"
            >
              <svg
                class="w-6 h-6 text-gray-400 dark:text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15.5 9.5C14.5 8.5 13.5 8 12 8C10.5 8 9.5 8.5 8.5 9.5M12 8C9.33 8 7.5 9.83 7.5 12C7.5 12.5 7.5 13 7.7 13.5M12 8C14.67 8 16.5 9.83 16.5 12C16.5 12.5 16.5 13 16.3 13.5M12 16C10.5 16 9.5 15.5 8.5 14.5M12 16C13.5 16 14.5 15.5 15.5 14.5"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 20C15.5 20 19 18.5 21 16C19 13.5 15.5 12 12 12C8.5 12 5 13.5 3 16C5 18.5 8.5 20 12 20Z"
                ></path>
              </svg>
            </button>
            <!-- twitter -->
            <button
              class="px-3 py-2 rounded-lg border transition-all hover:shadow-lg mx-1 my-1"
            >
              <svg
                class="w-6 h-6 text-gray-400 dark:text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15.5 9.5C14.5 8.5 13.5 8 12 8C10.5 8 9.5 8.5 8.5 9.5M12 8C9.33 8 7.5 9.83 7.5 12C7.5 12.5 7.5 13 7.7 13.5M12 8C14.67 8 16.5 9.83 16.5 12C16.5 12.5 16.5 13 16.3 13.5M12 16C10.5 16 9.5 15.5 8.5 14.5M12 16C13.5 16 14.5 15.5 15.5 14.5"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 20C15.5 20 19 18.5 21 16C19 13.5 15.5 12 12 12C8.5 12 5 13.5 3 16C5 18.5 8.5 20 12 20Z"
                ></path>
              </svg>
            </button>
            <!-- google -->
            <button
              class="px-3 py-2 rounded-lg border transition-all hover:shadow-lg mx-1 my-1"
            >
              <svg
                class="w-6 h-6 text-gray-400 dark:text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15.5 9.5C14.5 8.5 13.5 8 12 8C10.5 8 9.5 8.5 8.5 9.5M12 8C9.33 8 7.5 9.83 7.5 12C7.5 12.5 7.5 13 7.7 13.5M12 8C14.67 8 16.5 9.83 16.5 12C16.5 12.5 16.5 13 16.3 13.5M12 16C10.5 16 9.5 15.5 8.5 14.5M12 16C13.5 16 14.5 15.5 15.5 14.5"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 20C15.5 20 19 18.5 21 16C19 13.5 15.5 12 12 12C8.5 12 5 13.5 3 16C5 18.5 8.5 20 12 20Z"
                ></path>
              </svg>
            </button>
            <!-- apple -->
            <button
              class="px-3 py-2 rounded-lg border transition-all hover:shadow-lg mx-1 my-1"
            >
              <svg
                class="w-6 h-6 text-gray-400 dark:text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15.5 9.5C14.5 8.5 13.5 8 12 8C10.5 8 9.5 8.5 8.5 9.5M12 8C9.33 8 7.5 9.83 7.5 12C7.5 12.5 7.5 13 7.7 13.5M12 8C14.67 8 16.5 9.83 16.5 12C16.5 12.5 16.5 13 16.3 13.5M12 16C10.5 16 9.5 15.5 8.5 14.5M12 16C13.5 16 14.5 15.5 15.5 14.5"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 20C15.5 20 19 18.5 21 16C19 13.5 15.5 12 12 12C8.5 12 5 13.5 3 16C5 18.5 8.5 20 12 20Z"
                ></path>
              </svg>
            </button>
          </div>
          <!-- sign up -->
          <div
            class="mt-20 text-sm font-light text-gray-500 dark:text-gray-400 inline-flex justify-center items-center w-full"
          >
            Don’t have an account yet?
            <router-link
              :to="{ name: 'register' }"
              class="font-medium text-blue-400 hover:underline dark:text-primary-500 ml-2"
              >Sign up</router-link
            >
          </div>
        </div>
        <!-- </div> -->
      </div>
    </div>
  </section>
</template>
<script lang="ts" setup>
import { ref } from "vue";
import AuthRepository from "@/repositories/AuthRepository";
import { useRouter } from "vue-router";
const router = useRouter();
const email = ref("");
const password = ref("");

const authUser = async () => {
  const response = await AuthRepository.login(email.value, password.value);
  if (response) {
    router.push("/dashboard");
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
  filter: progid:DXImageTransform.Microsoft.gradient(startColorstr="#2ecc71",endColorstr="#aff3cc",GradientType=1);
}
.text-shadow {
  filter: drop-shadow(0px 4px 4px rgba(0, 0, 2, 0.25));
}
.with-line {
  @apply before:absolute before:content-[''] before:w-[40%] before:h-[2px] before:bg-gray-300 before:left-0 
  after:absolute after:content-[''] after:w-[40%] after:h-[2px] after:bg-gray-300 after:right-0;
}
</style>
