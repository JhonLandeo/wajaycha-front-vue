import type { BandStatus } from "@/utils/paretoBand";

const STATUS_ICONS: Record<BandStatus, string> = {
  "on-track": "hi-check-circle",
  warning: "hi-exclamation-circle",
  over: "hi-x-circle",
  unbudgeted: "hi-minus-circle",
};

const STATUS_ICON_CLASSES: Record<BandStatus, string> = {
  "on-track": "text-success",
  warning: "text-warning",
  over: "text-danger",
  unbudgeted: "text-ink-faint",
};

const STATUS_LABELS: Record<BandStatus, string> = {
  "on-track": "En ritmo",
  warning: "Cerca del limite",
  over: "Excedido",
  unbudgeted: "Sin presupuesto",
};

export const statusIcon = (status: BandStatus) => STATUS_ICONS[status];

export const statusIconClass = (status: BandStatus) => STATUS_ICON_CLASSES[status];

export const statusLabel = (status: BandStatus) => STATUS_LABELS[status];
