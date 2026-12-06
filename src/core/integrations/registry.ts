import type { Connector } from "./connector";
import { demoCrm } from "./connectors/demo-crm";
import { demoSirh } from "./connectors/demo-sirh";
import { demoPa } from "./connectors/demo-pa";
import { gmail } from "./connectors/gmail";

/** Connecteurs disponibles. En production : hubspot, pennylane, gmail, outlook, open banking… */
export const CONNECTORS: Record<string, Connector> = {
  [demoCrm.id]: demoCrm as Connector,
  [demoSirh.id]: demoSirh as Connector,
  [demoPa.id]: demoPa as Connector,
  [gmail.id]: gmail as Connector,
};
