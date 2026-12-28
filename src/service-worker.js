/* eslint-disable no-restricted-globals */
// Keeps the app's own files on the device so it opens without a network.
// It never sees or stores the budget data, which stays in localStorage.
import { clientsClaim } from "workbox-core";
import { createHandlerBoundToURL, precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL(`${process.env.PUBLIC_URL}/index.html`), { denylist: [/\/[^/?]+\.[^/]+$/] }));

// A new version waits until the person chooses to refresh.
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
