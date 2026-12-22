import { toast as base } from "notch-toast";
import type { NotchToastOptions } from "notch-toast";

const DEFAULT_DURATION_MS = 3000;

function withDuration(options?: NotchToastOptions): NotchToastOptions {
  return { duration: DEFAULT_DURATION_MS, ...options };
}

export const toast = Object.assign(
  (title: string, options?: NotchToastOptions) =>
    base(title, withDuration(options)),
  {
    success: (title: string, options?: NotchToastOptions) =>
      base.success(title, withDuration(options)),
    error: (title: string, options?: NotchToastOptions) =>
      base.error(title, withDuration(options)),
    warning: (title: string, options?: NotchToastOptions) =>
      base.warning(title, withDuration(options)),
    info: (title: string, options?: NotchToastOptions) =>
      base.info(title, withDuration(options)),
    loading: (title: string, options?: NotchToastOptions) =>
      base.loading(title, options),
    promise: base.promise,
    update: base.update,
    dismiss: base.dismiss,
  }
);
