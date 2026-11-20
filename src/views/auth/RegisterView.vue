<template>
  <main class="bg-surface min-h-dvh flex w-full">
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
        <span class="w-full h-0.5 my-5 bg-surface flex"></span>
        <div class="flex items-center gap-4">
          <strong class="px-3 py-2 rounded-lg bg-surface-raised text-action-strong uppercase text-2xl shadow-lg">W</strong>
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
            class="px-3 py-2 rounded-lg bg-surface-raised text-action-strong uppercase text-2xl shadow-lg">W</strong>
          <h1 class="text-xl md:text-2xl font-bold leading-tight tracking-tight text-ink">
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
          <Field label="Nombre *" input-id="name" :error="errors.name">
            <template #default="{ id, describedBy, invalid }">
              <input type="text" name="name" :id="id" class="form-input"
                placeholder="John Doe" autocomplete="given-name"
                :aria-invalid="invalid || undefined" :aria-describedby="describedBy" v-model="name" />
            </template>
          </Field>

          <Field label="Apellido *" input-id="Last-name" :error="errors.lastName">
            <template #default="{ id, describedBy, invalid }">
              <input type="text" name="lastName" :id="id" class="form-input"
                placeholder="John Doe" autocomplete="family-name"
                :aria-invalid="invalid || undefined" :aria-describedby="describedBy" v-model="lastName" />
            </template>
          </Field>

          <Field label="Email *" input-id="email" :error="errors.email">
            <template #default="{ id, describedBy, invalid }">
              <input type="email" name="email" :id="id" class="form-input"
                placeholder="name@company.com" autocomplete="email"
                :aria-invalid="invalid || undefined" :aria-describedby="describedBy" v-model="email" />
            </template>
          </Field>

          <Field label="N° WhatsApp (con código, ej. 51...) *" input-id="whatsapp_phone" :error="errors.whatsapp_phone">
            <template #default="{ id, describedBy, invalid }">
              <input type="tel" inputmode="numeric" name="whatsapp_phone" :id="id" class="form-input"
                placeholder="51987654321" autocomplete="tel"
                :aria-invalid="invalid || undefined" :aria-describedby="describedBy" v-model="whatsapp_phone" />
            </template>
          </Field>

          <Field label="Contraseña *" input-id="password" :error="errors.password">
            <template #default="{ id, describedBy, invalid }">
              <div class="flex relative">
                <input :type="showPassword ? 'text' : 'password'" name="password" :id="id" placeholder="••••••••"
                  class="form-input pr-12" autocomplete="new-password"
                  :aria-invalid="invalid || undefined" :aria-describedby="describedBy" v-model="password" />
                <IconButton
                  class="absolute right-0 inset-y-0"
                  :icon="showPassword ? 'oi-eye-closed' : 'oi-eye'"
                  label="Mostrar u ocultar la contraseña"
                  variant="ghost"
                  :pressed="showPassword"
                  aria-controls="password"
                  @click="showPassword = !showPassword" />
              </div>
            </template>
          </Field>

          <Field label="Confirmar contraseña *" input-id="password_confirmation" :error="errors.password_confirmation">
            <template #default="{ id, describedBy, invalid }">
              <div class="flex relative">
                <input :type="showPassword ? 'text' : 'password'" name="password_confirmation"
                  :id="id" placeholder="••••••••" class="form-input pr-12" autocomplete="new-password"
                  :aria-invalid="invalid || undefined" :aria-describedby="describedBy"
                  v-model="password_confirmation" />
                <IconButton
                  class="absolute right-0 inset-y-0"
                  :icon="showPassword ? 'oi-eye-closed' : 'oi-eye'"
                  label="Mostrar u ocultar la confirmación de la contraseña"
                  variant="ghost"
                  :pressed="showPassword"
                  aria-controls="password_confirmation"
                  @click="showPassword = !showPassword" />
              </div>
            </template>
          </Field>

          <!--
            `bg-action-strong` y no `bg-action`: blanco sobre #2ECC71 da 2.1:1 y
            WCAG AA pide 4.5:1 para texto normal. El verde de marca no puede
            cargar texto blanco; #1E8449 —mismo tono, más oscuro— da 4.7:1.
          -->
          <Button type="submit" block :loading="isSubmitting">
            {{ isSubmitting ? 'Registrando...' : 'Regístrate ahora' }}
          </Button>
        </form>

        <!--
          El mismo boton que el login, y a proposito: con Google no existe un
          "registrarse" aparte. La primera vez que alguien entra, el backend
          crea la cuenta; las siguientes la encuentra. Un formulario menos que
          llenar es la razon entera por la que esto se construyo.
        -->
        <div v-if="googleStatus !== 'unconfigured'">
          <div aria-hidden="true"
            class="my-6 w-full flex justify-center items-center font-bold text-2xl with-line text-ink-muted relative">
            O
          </div>
          <div class="flex flex-col items-center gap-3 mt-5">
            <div ref="googleHost" class="w-full flex justify-center"></div>
            <p v-if="googleStatus === 'unavailable'" role="status" class="text-sm text-ink-muted text-center max-w-xs">
              No pudimos cargar el registro con Google. Revisá tu conexión, o
              creá tu cuenta con email y contraseña.
            </p>
          </div>
        </div>

        <!-- sign in -->
        <p class="mt-10 text-sm font-normal text-ink-muted inline-flex flex-wrap justify-center items-center gap-x-2 w-full">
          ¿Tienes una cuenta?
          <!--
            `min-h-6` y no sólo el texto: a 14px la caja del enlace mide 21px de
            alto y WCAG 2.2 AA (2.5.8) pide 24 como piso. Con el dedo, 3px de
            diferencia es errarle.
          -->
          <router-link :to="{ name: 'login' }"
            class="inline-flex items-center min-h-6 font-medium text-info underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-strong">
            Iniciar sesión
          </router-link>
        </p>
      </div>
    </div>
  </main>
</template>
<script lang="ts" setup>
import { onMounted, ref } from "vue";
import Button from "@/components/Button.vue";
import Field from "@/components/Field.vue";
import IconButton from "@/components/IconButton.vue";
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
  @apply before:absolute before:content-[''] before:w-2/5 before:h-0.5 before:bg-line before:left-0 after:absolute after:content-[''] after:w-2/5 after:h-0.5 after:bg-line after:right-0;
}
</style>
