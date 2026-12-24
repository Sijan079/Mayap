// A short message after a save. It lives outside the screens, so it stays up when a form closes or the page changes.
const SHOW_FOR = 5000;
let message = "";
let timer: ReturnType<typeof setTimeout> | undefined;
const watching = new Set<() => void>();

export const savedMessage = () => message;

export function showSaved(text = "Saved") {
  clearTimeout(timer);
  message = text;
  for (const update of watching) update();
  if (text) timer = setTimeout(() => showSaved(""), SHOW_FOR);
}

export function watchSaved(update: () => void) {
  watching.add(update);
  return () => { watching.delete(update); };
}
