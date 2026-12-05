import type { Connector } from "./connector";
import { demoCrm } from "./connectors/demo-crm";

/** Connecteurs disponibles. En production : hubspot, pennylane, gmail, outlook, open banking… */
export const CONNECTORS: Record<string, Connector> = {
  [demoCrm.id]: demoCrm as Connector,
};
