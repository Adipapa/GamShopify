self.addEventListener("push", event => {
 let data = {};
 try { data = event.data ? event.data.json() : {}; } catch {}
 const title = data.title || "New Vendora order";
 const options = { body: data.body || "A customer has placed an order.", icon: "/images/vendorlogo.png", badge: "/images/vendorlogo.png", data: { url: data.url || "/dashboard/orders" }, tag: data.tag || "vendora-order", renotify: true };
 event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
 event.notification.close();
 const target = new URL(event.notification.data?.url || "/dashboard/orders", self.location.origin).href;
 event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
  for (const client of list) if (client.url.startsWith(self.location.origin) && "focus" in client) { client.navigate(target); return client.focus(); }
  return clients.openWindow(target);
 }));
});