import { redirect } from "next/navigation";

/** Les alertes vivent désormais dans la boîte « À traiter ». */
export default function AlertsPage() {
  redirect("/a-traiter?f=alert");
}
