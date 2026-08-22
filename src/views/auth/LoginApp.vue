<template>
  <section class="bg-white">
    <div class="flex items-center justify-center w-screen">
      <div class="w-3/5 md:w-4/5 h-screen relative before hidden lg:flex">
        <img src="@/assets/images/png/bg-login.png" alt="wajaychay" class="object-cover w-full h-full" />
        <div class="block absolute bottom-20 xl:left-20 left-10 max-w-[40vh] xl:max-w-[70vh] text-white">
          <h2 class="text-[5vh] xl:text-[6vh] relative leading-[7vh]">
            Sus preocupaciones financieras nos importan
          </h2>
          <span class="w-full h-[3px] my-5 bg-white flex"></span>
          <div class="flex items-center">
            <strong
              class="px-3 py-2 rounded-lg bg-secondary text-primary uppercase text-[3vh] shadow-lg mr-4 flex">W</strong>
            <div class="flex flex-col">
              <h1 class="text-[3vh] font-bold uppercase">wajaycha</h1>
              <span class="text-lg text-[2vh]">Su rastreador financiero de <b>confianza</b></span>
            </div>
          </div>
        </div>
      </div>
      <div
        class="md:w-3/5 lg:w-2/5 sm:w-4/5 w-full flex h-screen justify-center items-center justify-center px-10 sm:px-5">
        <!-- <div
          class="w-full bg-white rounded-lg shadow  md:mt-0 sm:max-w-md xl:p-0"
        > -->
        <div class="lg:p-6 p-10 w-full h-auto lg:max-w-md">
          <div class="mb-14">
            <strong class="px-3 py-2 rounded-lg bg-secondary text-primary uppercase text-2xl shadow-lg">W</strong>
            <span class="text-xl font-bold leading-tight tracking-tight text-primary md:text-3xl  ml-3 tesxt-shadow">
              Inicia sesión en tu cuenta
            </span>
          </div>
          <form class="space-y-4 md:space-y-6" action="#">
            <div>
              <label for="email" class="block mb-2 text-sm font-medium text-gray-900 ">Email</label>
              <input type="email" name="email" id="email" class="form-input" :class="{ 'border-red-500': errors.email }"
                placeholder="name@company.com" v-model="email" />
              <span class="text-xs text-red-500 mt-1" v-if="errors.email">{{ errors.email }}</span>
            </div>
            <div>
              <label for="password" class="block mb-2 text-sm font-medium text-gray-900 ">Contraseña</label>
              <div class="flex flex-col relative">
                <div class="flex relative">
                  <input :type="showPassword ? 'text' : 'password'" name="password" id="password" placeholder="••••••••"
                    class="form-input" :class="{ 'border-red-500': errors.password }" v-model="password"
                    style="padding-right: 4vh !important;" />
                  <button type="button" class="absolute right-0 inset-y-0 px-3 flex items-center justify-center text-gray-500 hover:text-gray-700" aria-label="Mostrar u ocultar la contraseña"
                    @click="showPassword = !showPassword">
                    <v-icon :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"></v-icon>
                  </button>
                </div>
                <span class="text-xs text-red-500 mt-1" v-if="errors.password">{{ errors.password }}</span>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <div class="flex items-start">
                <div class="flex items-center h-5">
                  <input id="remember" aria-describedby="remember" type="checkbox"
                    class="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-primary-300  " />
                </div>
                <div class="ml-3 text-sm">
                  <label for="remember" class="text-gray-500 ">Recordarme</label>
                </div>
              </div>
              <a href="#" class="text-sm font-medium text-blue-500 hover:underline">¿Has olvidado tu contraseña?</a>
            </div>
            <button type="submit"
              class="w-full bg-primary border border-primary font-bold rounded-lg py-2 text-white transition-all duration-800 hover:shadow-xl hover:bg-primaryDark disabled:opacity-50"
              @click.prevent="onSubmit" :disabled="isSubmitting">
              {{ isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión' }}
            </button>
          </form>
          <!--
            Acá vivían cuatro botones —Facebook, Twitter, Google, Apple— y
            ninguno tenía un `@click`. Eran borde de color e ícono: prometían
            cuatro puertas y no abrían ninguna. Queda la única que existe de
            verdad, y cuando tampoco esa está disponible no se dibuja nada, ni
            siquiera el separador. Un botón muerto es peor que ningún botón.
          -->
          <div v-if="googleStatus !== 'unconfigured'">
            <div
              class="my-6 w-full flex justify-center items-center font-bold text-2xl with-line text-gray-300 relative">
              O
            </div>
            <div class="flex flex-col items-center gap-3 mt-5">
              <div ref="googleHost"></div>
              <p v-if="googleStatus === 'unavailable'" class="text-xs text-gray-500 text-center max-w-xs">
                No pudimos cargar el acceso con Google. Revisá tu conexión, o entrá
                con tu email y contraseña.
              </p>
            </div>
          </div>
          <!-- sign up -->
          <div class="mt-20 text-sm font-normal text-gray-500  inline-flex justify-center items-center w-full">
            ¿Aún no tienes una cuenta?
            <router-link :to="{ name: 'register' }" class="font-medium text-blue-400 hover:underline  ml-2">Regístrate
              ahora</router-link>
          </div>
        </div>
        <!-- </div> -->
      </div>
    </div>
  </section>
</template>
<script lang="ts" setup>
import { onMounted, ref } from "vue";
import AuthRepository from "@/repositories/AuthRepository";
import { useRouter } from "vue-router";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';
import { useToast } from "vue-toastification";
import { useGoogleSignIn } from "@/composables/useGoogleSignIn";

const router = useRouter();
const toast = useToast();

const schema = yup.object({
  email: yup.string().required('El email es obligatorio').email('Formato de email inválido'),
  password: yup.string().required('La contraseña es obligatoria'),
});

const { handleSubmit, errors, setErrors, isSubmitting } = useForm({
  validationSchema: schema,
});

const { value: email } = useField<string>('email');
const { value: password } = useField<string>('password');

const onSubmit = handleSubmit(async (values) => {
  try {
    const success = await AuthRepository.login(values.email, values.password);
    if (success) {
      router.push("/dashboard");
    }
  } catch (error: any) {
    if (error.response?.status === 422) {
      setErrors(error.response.data.errors);
    } else {
      toast.error(error.response?.data?.message || "Error al iniciar sesión");
    }
  }
});

const showPassword = ref<boolean>(false);

const googleHost = ref<HTMLElement | null>(null);

// La credencial de Google se cambia por el JWT de la API y a partir de ahí el
// resto de la aplicación no distingue por dónde entró la persona: misma sesión,
// mismo destino.
const { status: googleStatus, start: startGoogle } = useGoogleSignIn(async (credential) => {
  try {
    const success = await AuthRepository.loginWithGoogle(credential);
    if (success) {
      router.push("/dashboard");
    }
  } catch (error) {
    // `unknown` y no `any`: el `any` de arriba es deuda que ya estaba, y este
    // archivo no es el lugar para agrandarla.
    const message = (error as { response?: { data?: { message?: string } } })
      ?.response?.data?.message;
    toast.error(message || "No pudimos iniciar sesión con Google");
  }
});

// En `onMounted` porque `googleHost` es un ref de plantilla: antes del montaje
// todavía no hay nodo donde Google pueda dibujar su botón.
onMounted(() => {
  if (googleHost.value) {
    void startGoogle(googleHost.value);
  }
});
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
  background: -moz-linear-gradient(0deg,
      rgba(46, 204, 113, 1) 0%,
      rgba(46, 204, 113, 1) 30%,
      rgba(175, 243, 204, 0.458420868347339) 100%);
  background: -webkit-linear-gradient(0deg,
      rgba(46, 204, 113, 1) 0%,
      rgba(46, 204, 113, 1) 30%,
      rgba(175, 243, 204, 0.458420868347339) 100%);
  background: linear-gradient(0deg,
      rgba(46, 204, 113, 1) 0%,
      rgba(46, 204, 113, 1) 30%,
      rgba(175, 243, 204, 0.458420868347339) 100%);
  filter: progid:DXImageTransform.Microsoft.gradient(startColorstr="#2ecc71", endColorstr="#aff3cc", GradientType=1);
}

.text-shadow {
  filter: drop-shadow(0px 4px 4px rgba(0, 0, 2, 0.25));
}

.with-line {
  @apply before:absolute before:content-[''] before:w-[40%] before:h-[2px] before:bg-gray-300 before:left-0 after:absolute after:content-[''] after:w-[40%] after:h-[2px] after:bg-gray-300 after:right-0;
}
</style>
