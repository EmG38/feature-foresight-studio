import { useSyncExternalStore } from "react";

/** Who is signed in to the prototype. It decides the sidebar; the screens are the same. */
export type PrototypeRole = "company" | "superadmin";

const KEY = "prototype-role";
const EVENT = "prototype-role-change";

function read(): PrototypeRole {
  try {
    return localStorage.getItem(KEY) === "superadmin" ? "superadmin" : "company";
  } catch {
    return "company";
  }
}

export function setPrototypeRole(role: PrototypeRole) {
  try {
    localStorage.setItem(KEY, role);
  } catch {
    // Private mode: the choice lasts until the page is left.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Company admin until someone picks Super admin in the prototype navigator; remembered here. */
export const usePrototypeRole = () =>
  useSyncExternalStore(subscribe, read, (): PrototypeRole => "company");
