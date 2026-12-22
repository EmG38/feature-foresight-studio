/** After a blocked save: bring the first field with an error into view and focus it. */
export function scrollToFirstError(root: ParentNode = document) {
  requestAnimationFrame(() => {
    const el = root.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]');
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (el?.matches("input, button")) el.focus({ preventScroll: true });
  });
}
