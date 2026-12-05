import "./assets/main.css";
import "./assets/global.css";
import "vue-select/dist/vue-select.css";

import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/poppins/900.css";


import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import App from "@/App.vue";
import { useThemeStore } from "@/stores/theme";
import router from "./router";


// datepicker
import VueDatePicker from "@vuepic/vue-datepicker";
import "@vuepic/vue-datepicker/dist/main.css";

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
  // FcGoogle, BiApple, BiTwitter y BiFacebook se fueron con los botones sociales
  // decorativos del login. Google ahora dibuja su propio botón desde su script.
  OiEye,
  OiEyeClosed,
  CoDropbox,
  RiPieChart2Fill,
  IoTextSharp,
  FaEdit,
  FaTrashAlt,
  FaBoxes,
  FaBox,
  FaAppleAlt,
  FaCarrot,
  FaDrumstickBite,
  FaEgg,
  FaSeedling,
  FaBreadSlice,
  FaCoffee,
  FaBroom,
  FaQuestionCircle,
  LaMoneyBillWaveAltSolid,
  HiSolidCloudUpload,
  MdBalance,
  GiReceiveMoney,
  GiPayMoney,
  ViFileTypePdf,
  HiRefresh,
  HiPlus,
  HiSearch,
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
  RiCheckboxCircleLine,
  HiHome,
  HiChevronRight,
  HiChevronLeft,
  HiMenu,
  HiChevronDown,
  HiLogout,
  HiViewGrid,
  HiViewList,
  HiX,
  HiCheckCircle,
  HiExclamationCircle,
  HiXCircle,
  HiMinusCircle,
  HiAdjustments,
  FaCog,
  RiTelegramFill,
  HiClipboardCopy,
  RiFileCopy2Line,
  RiLinksLine,
  RiScissorsCutLine,
  HiSun,
  HiMoon,
  HiDesktopComputer,
  HiShoppingCart,
  HiCalendar,
  HiChatAlt2,
  HiCog,
  HiCash,
  HiBookOpen,
  HiClipboardList,
  HiShare,
  HiPhotograph,
  HiSwitchHorizontal,
  HiSparkles,
  HiPencil,
  HiArrowRight,
  HiTrash,
  HiDotsHorizontal
} from "oh-vue-icons/icons";

addIcons(
  OiEye,
  OiEyeClosed,
  CoDropbox,
  RiPieChart2Fill,
  IoTextSharp,
  FaEdit,
  FaTrashAlt,
  FaBoxes,
  FaBox,
  FaAppleAlt,
  FaCarrot,
  FaDrumstickBite,
  FaEgg,
  FaSeedling,
  FaBreadSlice,
  FaCoffee,
  FaBroom,
  FaQuestionCircle,
  LaMoneyBillWaveAltSolid,
  HiSolidCloudUpload,
  MdBalance,
  GiReceiveMoney,
  GiPayMoney,
  ViFileTypePdf,
  HiRefresh,
  HiPlus,
  HiSearch,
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
  RiCheckboxCircleLine,
  HiHome,
  HiChevronRight,
  HiMenu,
  HiChevronDown,
  HiLogout,
  HiViewGrid,
  HiViewList,
  HiX,
  HiCheckCircle,
  HiExclamationCircle,
  HiXCircle,
  HiMinusCircle,
  HiAdjustments,
  HiChevronLeft,
  FaCog,
  RiTelegramFill,
  HiClipboardCopy,
  RiFileCopy2Line,
  RiLinksLine,
  RiScissorsCutLine,
  HiSun,
  HiMoon,
  HiDesktopComputer,
  HiShoppingCart,
  HiCalendar,
  HiChatAlt2,
  HiCog,
  HiCash,
  HiBookOpen,
  HiClipboardList,
  HiShare,
  HiPhotograph,
  HiSwitchHorizontal,
  HiSparkles,
  HiPencil,
  HiArrowRight,
  HiTrash,
  HiDotsHorizontal
);

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
app.component("VueDatePicker", VueDatePicker);
app.component("vSelect", vSelect);
app.use(pinia);

// Se instancia acá y no dentro de un componente: el store es el único dueño de
// la clase `dark` en `<html>`, y si nadie lo toca su `watch` nunca corre. El
// script en línea de `index.html` ya puso la clase correcta antes de pintar;
// esto toma la posta para todo lo que pase después.
useThemeStore();
app.component("v-icon", OhVueIcon);
app.use(router);
app.use(money);

app.use(VueLazyLoad, {});
app.use(Toast);
app.directive("tooltip", tooltipDirective);

app.mount("#app");
