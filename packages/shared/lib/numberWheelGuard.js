// Chrome mengubah nilai input number yang sedang fokus saat wheel; lepas fokus, halaman tetap bisa scroll.
export function installNumberWheelGuard(target = document) {
  const onWheel = (event) => {
    const field = event.target;
    if (field?.type === "number" && field === document.activeElement) field.blur();
  };
  target.addEventListener("wheel", onWheel, { capture: true, passive: true });
  return () => target.removeEventListener("wheel", onWheel, { capture: true });
}
