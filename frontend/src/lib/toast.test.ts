import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "./toast";

const mocks = vi.hoisted(() => ({
  base: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
  loading: vi.fn(),
}));

vi.mock("notch-toast", () => ({
  toast: Object.assign(mocks.base, {
    success: mocks.success,
    error: mocks.error,
    warning: mocks.warning,
    info: mocks.info,
    loading: mocks.loading,
    promise: vi.fn(),
    update: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("toast defaults", () => {
  it("auto-dismisses success and error toasts after three seconds", () => {
    toast.success("Saved");
    toast.error("Nope");

    expect(mocks.success).toHaveBeenCalledWith("Saved", { duration: 3000 });
    expect(mocks.error).toHaveBeenCalledWith("Nope", { duration: 3000 });
  });

  it("keeps the dismissible flag while still timing out", () => {
    toast.error("Check the form", { dismissible: true });

    expect(mocks.error).toHaveBeenCalledWith("Check the form", {
      duration: 3000,
      dismissible: true,
    });
  });

  it("honours an explicit duration", () => {
    toast.error("Slow down", { duration: 8000 });

    expect(mocks.error).toHaveBeenCalledWith("Slow down", { duration: 8000 });
  });

  it("leaves loading toasts persistent until updated", () => {
    toast.loading("Working");

    expect(mocks.loading).toHaveBeenCalledWith("Working", undefined);
  });
});
