import type { Connector } from "../connector";

/**
 * CONNECTEUR SIRH DE DÉMONSTRATION — un logiciel RH fictif qui envoie ses
 * événements (arrivée, mise à jour, départ, absence) dans SON format.
 * Il alimente l'Équipe et l'agenda : la détection de fraude au président
 * s'appuie sur les absences, les plafonds sur la hiérarchie.
 */
type Employee = { id: string; first_name: string; last_name: string; work_email: string; job_title?: string; manager_email?: string; mobile?: string };
export type DemoSirhEvent =
  | { event: "employee.hired" | "employee.updated"; employee: Employee }
  | { event: "employee.left"; employee: Employee }
  | { event: "leave.approved"; leave: { id: string; employee_email: string; kind: "conges" | "deplacement"; label: string; from: string; to: string; place?: string; country_code?: string } };

export const demoSirh: Connector<DemoSirhEvent> = {
  id: "demo-sirh",
  name: "Logiciel RH de démonstration",
  auth: "api_key",
  capabilities: ["contacts", "calendar"],
  toPivot(raw) {
    if (raw.event === "leave.approved") {
      const l = raw.leave;
      return {
        kind: "absence",
        externalId: l.id,
        employeeEmail: l.employee_email,
        type: l.kind === "deplacement" ? "travel" : "absence",
        title: l.label,
        startsAt: l.from,
        endsAt: l.to,
        location: l.place,
        country: l.country_code,
      };
    }
    if (raw.event === "employee.hired" || raw.event === "employee.updated" || raw.event === "employee.left") {
      const e = raw.employee;
      return {
        kind: "employee",
        externalId: e.id,
        fullName: `${e.first_name} ${e.last_name}`,
        email: e.work_email,
        jobTitle: e.job_title,
        managerEmail: e.manager_email,
        phone: e.mobile,
        status: raw.event === "employee.left" ? "left" : "active",
      };
    }
    return null;
  },
};
