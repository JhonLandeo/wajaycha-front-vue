<template>
  <main class="bg-white dark:bg-neutral-900 min-h-dvh flex w-full">
    <!--
      Panel decorativo. Va con `aria-hidden` porque no aporta información que no
      esté en el formulario: es una foto con una frase de marketing que sólo
      existe a partir de `lg`. Un lector de pantalla que lo recorra escucha una
      marca y un eslogan antes de llegar a lo único que la pantalla pide.

      La imagen ya no es un `<img>`. Con `hidden lg:flex` el navegador igual la
      descargaba —`display:none` no cancela la descarga de un `<img>`— así que
      cada teléfono pagaba el fondo que nunca iba a ver. Como fondo de CSS dentro
      de una media query, abajo de 1024px no se pide.
    -->
    <div aria-hidden="true" class="hero relative hidden lg:flex lg:w-1/2 xl:w-3/5">
      <div class="self-end m-10 xl:m-20 max-w-lg text-white">
        <p class="text-3xl xl:text-4xl font-medium">
          Sus preocupaciones financieras nos importan
        </p>
        <span class="w-full h-[3px] my-5 bg-white flex"></span>
        <div class="flex items-center gap-4">
          <strong class="px-3 py-2 rounded-lg bg-secondary text-primaryDeep uppercase text-2xl shadow-lg">W</strong>
          <span class="flex flex-col">
            <span class="text-xl font-bold uppercase">wajaycha</span>
            <span class="text-base">Su rastreador financiero de <b>confianza</b></span>
          </span>
        </div>
      </div>
    </div>

    <div class="flex w-full lg:w-1/2 xl:w-2/5 items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
      <div class="w-full max-w-md">
        <div class="mb-8 sm:mb-12 flex items-center gap-3">
          <strong aria-hidden="true"
            class="px-3 py-2 rounded-lg bg-secondary text-primaryDeep uppercase text-2xl shadow-lg">W</strong>
          <h1 class="text-xl md:text-2xl font-bold leading-tight tracking-tight text-dark dark:text-neutral-100">
            Inicia sesión en tu cuenta
          </h1>
        </div>

        <!--
          `@submit.prevent` en el formulario y no `@click.prevent` en el botón.
          Con el handler colgado del click, entrar con la tecla Enter desde un
          campo disparaba el submit nativo contra `action="#"` — es decir, no
          entraba: recargaba. Quien no usa mouse no podía iniciar sesión.
        -->
        <form class="space-y-4 md:space-y-6" novalidate :aria-busy="isSubmitting" @submit.prevent="onSubmit">
          <div>
            <label for="email" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Email</label>
            <input type="email" name="email" id="email" class="form-input" :class="{ 'border-red-500': errors.email }"
              placeholder="name@company.com" autocomplete="username" :aria-invalid="Boolean(errors.email)"
              :aria-describedby="errors.email ? 'email-error' : undefined" v-model="email" />
            <!--
              `role="alert"` y un `aria-describedby` que apunta acá: el error ya
              no es sólo un texto rojo. Sin esto, quien no ve el color se queda
              con un formulario que no avanza y ninguna explicación.
            -->
            <span id="email-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.email">
              {{ errors.email }}
            </span>
          </div>

          <div>
            <label for="password" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Contraseña</label>
            <div class="flex flex-col relative">
              <div class="flex relative">
                <input :type="showPassword ? 'text' : 'password'" name="password" id="password" placeholder="••••••••"
                  class="form-input pr-12" :class="{ 'border-red-500': errors.password }"
                  autocomplete="current-password" :aria-invalid="Boolean(errors.password)"
                  :aria-describedby="errors.password ? 'password-error' : undefined" v-model="password" />
                <button type="button"
                  class="absolute right-0 inset-y-0 w-11 flex items-center justify-center text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-100 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
                  aria-label="Mostrar u ocultar la contraseña" :aria-pressed="showPassword"
                  @click="showPassword = !showPassword">
                  <v-icon :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"></v-icon>
                </button>
              </div>
              <span id="password-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.password">
                {{ errors.password }}
              </span>
            </div>
          </div>

          <!--
            Acá vivían un checkbox "Recordarme" y un enlace "¿Has olvidado tu
            contraseña?". El checkbox no tenía `v-model` ni lo leía nadie, y su
            `aria-describedby` se apuntaba a sí mismo; el enlace era `href="#"`
            contra una ruta de recuperación que no existe en el router. Los dos
            recibían foco de teclado y los dos prometían algo que no pasaba —
            el mismo motivo por el que se fueron los botones sociales muertos.
            Vuelven cuando exista el flujo, no antes.
          -->

          <!--
            `bg-primaryDeep` y no `bg-primary`: blanco sobre #2ECC71 da 2.1:1 y
            WCAG AA pide 4.5:1 para texto normal. El verde de marca no puede
            cargar texto blanco; #1E8449 —mismo tono, más oscuro— da 4.7:1.
          -->
          <button type="submit"
            class="w-full bg-primaryDeep border border-primaryDeep font-bold rounded-lg py-2.5 text-white transition-colors duration-300 motion-reduce:transition-none hover:bg-primaryDarker focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep disabled:opacity-60"
            :disabled="isSubmitting">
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
          <div aria-hidden="true"
            class="my-6 w-full flex justify-center items-center font-bold text-2xl with-line text-gray-500 dark:text-neutral-400 relative">
            O
          </div>
          <div class="flex flex-col items-center gap-3 mt-5">
            <div ref="googleHost" class="w-full flex justify-center"></div>
            <p v-if="googleStatus === 'unavailable'" role="status" class="text-sm text-gray-600 dark:text-neutral-400 text-center max-w-xs">
              No pudimos cargar el acceso con Google. Revisá tu conexión, o entrá
              con tu email y contraseña.
            </p>
          </div>
        </div>

        <!-- sign up -->
        <p class="mt-10 text-sm font-normal text-gray-600 dark:text-neutral-400 inline-flex flex-wrap justify-center items-center gap-x-2 w-full">
          ¿Aún no tienes una cuenta?
          <!--
            `min-h-6` y no sólo el texto: a 14px la caja del enlace mide 21px de
            alto y WCAG 2.2 AA (2.5.8) pide 24 como piso. Con el dedo, 3px de
            diferencia es errarle.
          -->
          <router-link :to="{ name: 'register' }"
            class="inline-flex items-center min-h-6 font-medium text-blue-600 dark:text-blue-400 underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep">
            Regístrate ahora
          </router-link>
        </p>
      </div>
    </div>
  </main>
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
  } catch (thrown) {
    // `unknown` y no `any`: la regla del repositorio lo prohíbe y el catch de
    // JavaScript ya entrega `unknown`. La forma se estrecha acá, que es donde
    // se sabe qué manda Axios.
    const error = thrown as {
      response?: { status?: number; data?: { message?: string; errors?: Record<string, string> } };
    };

    if (error.response?.status === 422 && error.response.data?.errors) {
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
/*
 * El degradado va en la misma propiedad que la foto, como primera capa: es
 * exactamente lo que hacía el `::before` que tapaba el panel entero, con un
 * pseudo-elemento menos y —lo que importa— dentro de la media query, así abajo
 * de `lg` el navegador no descarga nada.
 */
@media (min-width: 1024px) {
  .hero {
    background-image: linear-gradient(0deg,
        rgba(46, 204, 113, 1) 0%,
        rgba(46, 204, 113, 1) 30%,
        rgba(175, 243, 204, 0.458420868347339) 100%),
      url("../../assets/images/bg-login.webp");
    background-size: cover;
    background-position: center;
  }
}

.with-line {
  @apply before:absolute before:content-[''] before:w-[40%] before:h-[2px] before:bg-gray-300 dark:before:bg-neutral-700 before:left-0 after:absolute after:content-[''] after:w-[40%] after:h-[2px] after:bg-gray-300 dark:after:bg-neutral-700 after:right-0;
}
</style>
