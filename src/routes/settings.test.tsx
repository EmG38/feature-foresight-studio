import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/admin/AdminShell", () => ({ AdminShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/admin/AutoScoredBadge", () => ({ AutoScoredBadge: () => null }));
vi.mock("@/components/ui/ds-toast", () => ({ dsToast: vi.fn() }));

import { SettingsPage } from "./settings";
import { dsToast } from "@/components/ui/ds-toast";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const input = (label: string) => screen.getByRole("spinbutton", { name: `${label} weight` });

describe("settings allocation actions", () => {
  it("typing reallocates immediately and Undo restores the last allocation", () => {
    render(<SettingsPage />);
    fireEvent.change(input("Attendance"), { target: { value: "40" } });
    expect(input("Attendance")).toHaveValue(40);
    expect(input("Rating")).toHaveValue(20);
    fireEvent.click(screen.getByRole("button", { name: "Undo last change" }));
    expect(input("Attendance")).toHaveValue(25);
    expect(input("Rating")).toHaveValue(25);
    expect(screen.getByRole("button", { name: "Undo last change" })).toBeDisabled();
  });
  it("Save is enabled with unchanged defaults and with zero weights, and only shows success", () => {
    render(<SettingsPage />);
    const save = screen.getByRole("button", { name: "Save Weights" });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(dsToast).toHaveBeenCalledWith("success", "Weights saved successfully.", "weights");
    fireEvent.change(input("Attendance"), { target: { value: "100" } });
    expect(input("Rating")).toHaveValue(0);
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(dsToast).toHaveBeenCalledTimes(2);
  });
  it("Reset returns to 25% each and removes pins; Undo restores weights and pins", () => {
    render(<SettingsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Lock Rating" }));
    fireEvent.change(input("Attendance"), { target: { value: "100" } });
    expect(input("Attendance")).toHaveValue(75);
    expect(input("Rating")).toHaveValue(25);
    expect(input("Rating")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(input("Attendance")).toHaveValue(25);
    expect(input("Rating")).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Undo last change" }));
    expect(input("Attendance")).toHaveValue(75);
    expect(input("Rating")).toBeDisabled();
    expect(dsToast).not.toHaveBeenCalled();
  });
  it("the allocation edge supports keyboard changes including zero and Undo", () => {
    render(<SettingsPage />);
    const handle = screen.getByRole("slider", { name: "Attendance allocation" });
    fireEvent.keyDown(handle, { key: "Home" });
    expect(input("Attendance")).toHaveValue(0);
    expect(input("Rating")).toHaveValue(34);
    fireEvent.click(screen.getByRole("button", { name: "Undo last change" }));
    expect(input("Attendance")).toHaveValue(25);
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(input("Attendance")).toHaveValue(26);
  });
});