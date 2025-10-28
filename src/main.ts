import "./assets/main.css";
import "./assets/global.css";
import "vue-select/dist/vue-select.css";

import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import App from "@/App.vue";
import router from "./router";

import { initializeApp } from "firebase/app";

// import aws_exports from '@/aws-exports';
import VueCookies from "vue-cookies";

// datepicker
import VueDatePicker from "@vuepic/vue-datepicker";
import "@vuepic/vue-datepicker/dist/main.css";

// alert
import VueSweetalert2 from "vue-sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

// toast
import Toast from "vue-toastification";
import "vue-toastification/dist/index.css";

// lazy
import VueLazyLoad from "vue3-lazyload";

// money
import money from "v-money3";

// directive
import tooltipDirective from "@/directives/tooltipDirective";

// select
import vSelect from "vue-select";

// icons
import { addIcons, OhVueIcon } from "oh-vue-icons";
import {
  FcGoogle,
  BiApple,
  OiEye,
  OiEyeClosed,
  BiTwitter,
  BiFacebook,
  CoDropbox,
  RiPieChart2Fill,
  IoTextSharp,
  FaEdit,
  FaTrashAlt,
  FaBoxes,
  LaMoneyBillWaveAltSolid,
  HiSolidCloudUpload,
  MdBalance,
  GiReceiveMoney,
  GiPayMoney,
  ViFileTypePdf,
  HiRefresh,
  FaUser,
  BiChevronDown,
  MdSkippreviousSharp,
  MdSkipnextSharp,
  ViFileTypeExcel2,
  MdSavingsOutlined,
  BiCoin,
  GiMoneyStack,
  GiTakeMyMoney,
  MdSettingsOutlined,
  FcIdea,
  MdRuleRound,
  RiCheckboxCircleLine
} from "oh-vue-icons/icons";

addIcons(
  FcGoogle,
  BiApple,
  OiEye,
  OiEyeClosed,
  BiTwitter,
  BiFacebook,
  CoDropbox,
  RiPieChart2Fill,
  IoTextSharp,
  FaEdit,
  FaTrashAlt,
  FaBoxes,
  LaMoneyBillWaveAltSolid,
  HiSolidCloudUpload,
  MdBalance,
  GiReceiveMoney,
  GiPayMoney,
  ViFileTypePdf,
  HiRefresh,
  FaUser,
  BiChevronDown,
  MdSkippreviousSharp,
  MdSkipnextSharp,
  ViFileTypeExcel2,
  MdSavingsOutlined,
  BiCoin,
  GiMoneyStack,
  GiTakeMyMoney,
  MdSettingsOutlined,
  FcIdea,
  MdRuleRound,
  RiCheckboxCircleLine
);

// Amplify.configure(aws_exports);
const firebaseConfig = {
  apiKey: "AIzaSyDUUb0yxilG84zHKxql8JnX_PHbZ_FHwc8",
  authDomain: "expenses-f5cb3.firebaseapp.com",
  projectId: "expenses-f5cb3",
  storageBucket: "expenses-f5cb3.firebasestorage.app",
  messagingSenderId: "709714605832",
  appId: "1:709714605832:web:4069f07bcb48be79e91ebd",
  measurementId: "G-XG6KP8YKD7",
};
initializeApp(firebaseConfig);
const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
app.component("VueDatePicker", VueDatePicker);
app.component("vSelect", vSelect);
app.use(pinia);
app.component("v-icon", OhVueIcon);
app.use(router);
app.use(money);

app.use(VueLazyLoad, {});
app.use(VueSweetalert2);
app.use(Toast);
app.directive("tooltip", tooltipDirective);
app.use(VueCookies, {
  expires: "1d",
});

app.mount("#app");
