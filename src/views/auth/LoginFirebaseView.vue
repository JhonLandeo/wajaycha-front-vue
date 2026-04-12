<template>
  <section class="bg-gray-50 ">
    <div class="flex flex-col items-center justify-center px-6 py-8 mx-auto md:h-screen lg:py-0">
      <a href="#" class="flex items-center mb-6 text-2xl font-semibold text-gray-900 ">
        <img class="w-8 h-8 mr-2" src="https://flowbite.s3.amazonaws.com/blocks/marketing-ui/logo.svg" alt="logo" />
        Flowbite
      </a>
      <div class="w-full bg-white rounded-lg shadow  md:mt-0 sm:max-w-md xl:p-0  ">
        <div class="p-6 space-y-4 md:space-y-6 sm:p-8">
          <h1 class="text-xl font-bold leading-tight tracking-tight text-gray-900 md:text-2xl ">
            Sign in to your account
          </h1>
          <form class="space-y-4 md:space-y-6" action="#">
            <div>
              <label for="email" class="block mb-2 text-sm font-medium text-gray-900 ">Your email</label>
              <input type="email" name="email" id="email" class="form-input" :class="{ 'border-red-500': errors.email }"
                placeholder="name@company.com" v-model="email" />
              <span class="text-xs text-red-500 mt-1" v-if="errors.email">{{ errors.email }}</span>
            </div>
            <div>
              <label for="password" class="block mb-2 text-sm font-medium text-gray-900 ">Password</label>
              <input type="password" name="password" id="password" placeholder="••••••••" class="form-input"
                :class="{ 'border-red-500': errors.password }" v-model="password" />
              <span class="text-xs text-red-500 mt-1" v-if="errors.password">{{ errors.password }}</span>
            </div>
            <div class="flex items-center justify-between">
              <div class="flex items-start">
                <div class="flex items-center h-5">
                  <input id="remember" aria-describedby="remember" type="checkbox"
                    class="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-primary-300 " />
                </div>
                <div class="ml-3 text-sm">
                  <label for="remember" class="text-gray-500 ">Remember me</label>
                </div>
              </div>
              <a href="#" class="text-sm font-medium text-primary-600 hover:underline ">Forgot password?</a>
            </div>
            <button type="submit" class="w-full bg-success border border-green rounded py-2 text-white font-bold"
              @click.prevent="onSubmit">
              Sign in
            </button>
            <p class="text-sm font-light text-gray-500">
              Don’t have an account yet?
              <a href="#" class="font-medium text-primary-600 hover:underline ">Sign up</a>
            </p>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

const schema = yup.object({
  email: yup.string().required('El email es obligatorio').email('Formato de email inválido'),
  password: yup.string().required('La contraseña es obligatoria'),
});

const { handleSubmit, errors } = useForm({
  validationSchema: schema,
  initialValues: {
    email: "",
    password: "",
  }
});

const { value: email } = useField<string>('email');
const { value: password } = useField<string>('password');

const onSubmit = handleSubmit(async (values) => {
  const auth = getAuth();
  try {
    await signInWithEmailAndPassword(auth, values.email, values.password);
    alert("Successfully signed in");
  } catch (error: any) {
    alert("Error signing in: " + error.message);
  }
});
</script>
