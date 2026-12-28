// Offline support, update notices and the install prompt. Small subscribe/get stores so
// events that fire before React renders are not missed.
function createSignal(value = null) {
  const listeners = new Set();
  return {
    get: () => value,
    set: (next) => { value = next; listeners.forEach((l) => l()); },
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  };
}

export const waitingVersion = createSignal(); // the new service worker, once downloaded
export const installPrompt = createSignal(); // set while the browser offers installation

export function applyUpdate() {
  navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
  waitingVersion.get().postMessage("SKIP_WAITING");
}

export async function install() {
  const prompt = installPrompt.get();
  installPrompt.set(null); // the browser allows each prompt to be used once
  await prompt.prompt();
}

export function startPwa() {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt.set(e); });
  window.addEventListener("appinstalled", () => installPrompt.set(null));

  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register(`${process.env.PUBLIC_URL}/service-worker.js`).then((registration) => {
    const watch = (worker) => worker?.addEventListener("statechange", () => {
      // Without a controller this is the first install, not an update.
      if (worker.state === "installed" && navigator.serviceWorker.controller) waitingVersion.set(worker);
    });
    if (registration.waiting) waitingVersion.set(registration.waiting);
    watch(registration.installing);
    registration.addEventListener("updatefound", () => watch(registration.installing));
    // An installed app can stay open for days, so look again whenever it comes back into view.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update().catch(() => {});
    });
  }).catch(() => { /* the app still works, just not offline */ });
}
