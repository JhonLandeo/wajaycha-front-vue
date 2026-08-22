<template>
  <main class="bg-white dark:bg-neutral-900 min-h-dvh flex w-full">
    <!--
      Panel decorativo, gemelo del de `LoginApp`. Va con `aria-hidden` porque no
      aporta nada que no esté en el formulario, y la foto es fondo de CSS dentro
      de una media query: como `<img>` bajo `hidden lg:flex` el navegador la
      descargaba igual —`display:none` no cancela la descarga— y cada teléfono
      pagaba 1.2MB que nunca iba a ver.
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
            Regístrate en tu cuenta
          </h1>
        </div>

        <!--
          `@submit.prevent` en el formulario y no `@click.prevent` en el botón.
          Con el handler colgado del click, apretar Enter desde cualquier campo
          disparaba el submit nativo contra `action="#"`: recargaba en vez de
          registrar. Quien no usa mouse no podía crear una cuenta.
        -->
        <form class="space-y-4 md:space-y-6" novalidate :aria-busy="isSubmitting" @submit.prevent="onSubmit">
          <div>
            <label for="name" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Nombre *</label>
            <input type="text" name="name" id="name" class="form-input" :class="{ 'border-red-500': errors.name }"
              placeholder="John Doe" autocomplete="given-name" :aria-invalid="Boolean(errors.name)"
              :aria-describedby="errors.name ? 'name-error' : undefined" v-model="name" />
            <!--
              `role="alert"` y un `aria-describedby` que apunta acá: el error ya
              no es sólo un texto rojo. Sin esto, quien no ve el color se queda
              con un formulario que no avanza y ninguna explicación.
            -->
            <span id="name-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.name">
              {{ errors.name }}
            </span>
          </div>

          <div>
            <label for="Last-name" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Apellido *</label>
            <input type="text" name="lastName" id="Last-name" class="form-input"
              :class="{ 'border-red-500': errors.lastName }" placeholder="John Doe" autocomplete="family-name"
              :aria-invalid="Boolean(errors.lastName)"
              :aria-describedby="errors.lastName ? 'lastName-error' : undefined" v-model="lastName" />
            <span id="lastName-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.lastName">
              {{ errors.lastName }}
            </span>
          </div>

          <div>
            <label for="email" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Email *</label>
            <input type="email" name="email" id="email" class="form-input" :class="{ 'border-red-500': errors.email }"
              placeholder="name@company.com" autocomplete="email" :aria-invalid="Boolean(errors.email)"
              :aria-describedby="errors.email ? 'email-error' : undefined" v-model="email" />
            <span id="email-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.email">
              {{ errors.email }}
            </span>
          </div>

          <div>
            <label for="whatsapp_phone" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">
              N° WhatsApp (con código, ej. 51...) *
            </label>
            <!--
              `type="tel"` e `inputmode="numeric"`: el campo sólo acepta dígitos
              —lo dice el propio esquema de yup— y con `type="text"` el teléfono
              abría el teclado de letras para escribir un número.
            -->
            <input type="tel" inputmode="numeric" name="whatsapp_phone" id="whatsapp_phone" class="form-input"
              :class="{ 'border-red-500': errors.whatsapp_phone }" placeholder="51987654321" autocomplete="tel"
              :aria-invalid="Boolean(errors.whatsapp_phone)"
              :aria-describedby="errors.whatsapp_phone ? 'whatsapp_phone-error' : undefined" v-model="whatsapp_phone" />
            <span id="whatsapp_phone-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1"
              v-if="errors.whatsapp_phone">
              {{ errors.whatsapp_phone }}
            </span>
          </div>

          <div>
            <label for="password" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">Contraseña *</label>
            <div class="flex flex-col relative">
              <div class="flex relative">
                <input :type="showPassword ? 'text' : 'password'" name="password" id="password" placeholder="••••••••"
                  class="form-input pr-12" :class="{ 'border-red-500': errors.password }" autocomplete="new-password"
                  :aria-invalid="Boolean(errors.password)"
                  :aria-describedby="errors.password ? 'password-error' : undefined" v-model="password" />
                <button type="button"
                  class="absolute right-0 inset-y-0 w-11 flex items-center justify-center text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-100 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
                  aria-label="Mostrar u ocultar la contraseña" aria-controls="password" :aria-pressed="showPassword"
                  @click="showPassword = !showPassword">
                  <v-icon :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"></v-icon>
                </button>
              </div>
              <span id="password-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1" v-if="errors.password">
                {{ errors.password }}
              </span>
            </div>
          </div>

          <div>
            <label for="password_confirmation" class="block mb-2 text-sm font-medium text-gray-900 dark:text-neutral-200">
              Confirmar contraseña *
            </label>
            <div class="flex flex-col relative">
              <div class="flex relative">
                <input :type="showPassword ? 'text' : 'password'" name="password_confirmation"
                  id="password_confirmation" placeholder="••••••••" class="form-input pr-12"
                  :class="{ 'border-red-500': errors.password_confirmation }" autocomplete="new-password"
                  :aria-invalid="Boolean(errors.password_confirmation)"
                  :aria-describedby="errors.password_confirmation ? 'password_confirmation-error' : undefined"
                  v-model="password_confirmation" />
                <!--
                  Los dos ojos comparten `showPassword` a propósito —hay un test
                  que lo afirma— pero sus etiquetas son distintas. Antes las dos
                  decían "Mostrar u ocultar la contraseña": un lector de pantalla
                  anunciaba el mismo botón dos veces sin manera de distinguirlos.
                -->
                <button type="button"
                  class="absolute right-0 inset-y-0 w-11 flex items-center justify-center text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-100 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep"
                  aria-label="Mostrar u ocultar la confirmación de la contraseña"
                  aria-controls="password_confirmation" :aria-pressed="showPassword"
                  @click="showPassword = !showPassword">
                  <v-icon :name="showPassword ? 'oi-eye-closed' : 'oi-eye'"></v-icon>
                </button>
              </div>
              <span id="password_confirmation-error" role="alert" class="block text-sm text-red-700 dark:text-red-400 mt-1"
                v-if="errors.password_confirmation">
                {{ errors.password_confirmation }}
              </span>
            </div>
          </div>

          <!--
            `bg-primaryDeep` y no `bg-primary`: blanco sobre #2ECC71 da 2.1:1 y
            WCAG AA pide 4.5:1 para texto normal. El verde de marca no puede
            cargar texto blanco; #1E8449 —mismo tono, más oscuro— da 4.7:1.
          -->
          <button type="submit"
            class="w-full bg-primaryDeep border border-primaryDeep font-bold rounded-lg py-2.5 text-white transition-colors duration-300 motion-reduce:transition-none hover:bg-primaryDarker focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep disabled:opacity-60"
            :disabled="isSubmitting">
            {{ isSubmitting ? 'Registrando...' : 'Regístrate ahora' }}
          </button>
        </form>

        <!--
          El mismo boton que el login, y a proposito: con Google no existe un
          "registrarse" aparte. La primera vez que alguien entra, el backend
          crea la cuenta; las siguientes la encuentra. Un formulario menos que
          llenar es la razon entera por la que esto se construyo.
        -->
        <div v-if="googleStatus !== 'unconfigured'">
          <div aria-hidden="true"
            class="my-6 w-full flex justify-center items-center font-bold text-2xl with-line text-gray-500 dark:text-neutral-400 relative">
            O
          </div>
          <div class="flex flex-col items-center gap-3 mt-5">
            <div ref="googleHost" class="w-full flex justify-center"></div>
            <p v-if="googleStatus === 'unavailable'" role="status" class="text-sm text-gray-600 dark:text-neutral-400 text-center max-w-xs">
              No pudimos cargar el registro con Google. Revisá tu conexión, o
              creá tu cuenta con email y contraseña.
            </p>
          </div>
        </div>

        <!-- sign in -->
        <p class="mt-10 text-sm font-normal text-gray-600 dark:text-neutral-400 inline-flex flex-wrap justify-center items-center gap-x-2 w-full">
          ¿Tienes una cuenta?
          <!--
            `min-h-6` y no sólo el texto: a 14px la caja del enlace mide 21px de
            alto y WCAG 2.2 AA (2.5.8) pide 24 como piso. Con el dedo, 3px de
            diferencia es errarle.
          -->
          <router-link :to="{ name: 'login' }"
            class="inline-flex items-center min-h-6 font-medium text-blue-600 dark:text-blue-400 underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryDeep">
            Iniciar sesión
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
  name: yup.string().required('El nombre es obligatorio'),
  lastName: yup.string().required('El apellido es obligatorio'),
  email: yup.string().required('El email es obligatorio').email('Formato de email inválido'),
  whatsapp_phone: yup.string().nullable().matches(/^[0-9]+$/, { message: 'Solo números', excludeEmptyString: true }).max(20, 'Máximo 20 caracteres'),
  password: yup.string().required('La contraseña es obligatoria').min(8, 'Debe tener al menos 8 caracteres'),
  password_confirmation: yup.string()
    .required('Debe confirmar la contraseña')
    .oneOf([yup.ref('password')], 'Las contraseñas no coinciden'),
});

const { handleSubmit, errors, setErrors, isSubmitting } = useForm({
  validationSchema: schema,
});

const { value: name } = useField<string>('name');
const { value: lastName } = useField<string>('lastName');
const { value: email } = useField<string>('email');
const { value: whatsapp_phone } = useField<string>('whatsapp_phone');
const { value: password } = useField<string>('password');
const { value: password_confirmation } = useField<string>('password_confirmation');

const onSubmit = handleSubmit(async (values) => {
  try {
    const success = await AuthRepository.signUpUser(
      values.email,
      values.password,
      values.name,
      values.password_confirmation,
      values.lastName,
      values.whatsapp_phone
    );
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
      // Antes acá no había nada: si el registro fallaba por algo que no fuera
      // validación —500, red caída— la pantalla se quedaba igual y en silencio.
      // Quien no ve nada no sabe si el botón anduvo.
      toast.error(error.response?.data?.message || "No pudimos crear tu cuenta");
    }
  }
});

const showPassword = ref<boolean>(false);

const googleHost = ref<HTMLElement | null>(null);

// `loginWithGoogle` en una pantalla de registro no es un descuido: el endpoint
// crea la cuenta si no existe y la encuentra si ya estaba. Quien llega acá por
// primera vez queda registrado; quien se equivocó de pantalla, entra igual.
//
// No se pide WhatsApp, y eso no deja a nadie a medias: el registro con
// contraseña ya lo acepta vacío, y el vínculo se hace después desde la
// aplicación.
const { status: googleStatus, start: startGoogle } = useGoogleSignIn(async (credential) => {
  try {
    const success = await AuthRepository.loginWithGoogle(credential);
    if (success) {
      router.push("/dashboard");
    }
  } catch (error) {
    const message = (error as { response?: { data?: { message?: string } } })
      ?.response?.data?.message;
    toast.error(message || "No pudimos crear tu cuenta con Google");
  }
}, 'signup_with');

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
      url("../../assets/images/bg-register.webp");
    background-size: cover;
    background-position: center;
  }
}

.with-line {
  @apply before:absolute before:content-[''] before:w-[40%] before:h-[2px] before:bg-gray-300 dark:before:bg-neutral-700 before:left-0 after:absolute after:content-[''] after:w-[40%] after:h-[2px] after:bg-gray-300 dark:after:bg-neutral-700 after:right-0;
}
</style>
