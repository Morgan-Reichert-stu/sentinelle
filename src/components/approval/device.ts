/** Identifiant de cet appareil (navigateur), pour ne pas demander la validation à l'appareil qui l'a lancée. */
export function deviceId() {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("sentinelle_device");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("sentinelle_device", id);
  }
  return id;
}
