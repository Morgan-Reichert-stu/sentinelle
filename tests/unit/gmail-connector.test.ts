import { describe, expect, it } from "vitest";
import { authResults, gmail, htmlToText, parseAddress, type GmailMessage } from "@/core/integrations/connectors/gmail";
import { pivotRecord } from "@/core/integrations/pivot";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const message = (over: Partial<GmailMessage> = {}, headers: Record<string, string> = {}): GmailMessage => ({
  id: "18c0ffee",
  internalDate: "1796472000000",
  labelIds: ["INBOX", "UNREAD"],
  payload: {
    mimeType: "multipart/alternative",
    headers: Object.entries({ From: '"Élodie Faure" <Elodie.Faure@trr-transport.fr>', To: "compta@nova-services.fr, Julien <julien@nova-services.fr>", Subject: "Nouveau RIB", "Authentication-Results": "mx.google.com; dkim=none; spf=pass smtp.mailfrom=trr-transport.fr; dmarc=fail (p=NONE)", ...headers }).map(([name, value]) => ({ name, value })),
    parts: [
      { mimeType: "text/plain", body: { data: b64("Bonjour,\nMerci d'utiliser notre nouvel IBAN.") } },
      { mimeType: "text/html", body: { data: b64("<p>Bonjour</p>") } },
    ],
  },
  ...over,
});

describe("connecteur Gmail : message → modèle pivot", () => {
  it("mail reçu : expéditeur, destinataires, texte, date et résultats d'authentification", () => {
    const p = gmail.toPivot(message());
    expect(pivotRecord.safeParse(p).success).toBe(true);
    expect(p).toMatchObject({ kind: "email", externalId: "18c0ffee", fromName: "Élodie Faure", fromAddress: "elodie.faure@trr-transport.fr", to: ["compta@nova-services.fr", "julien@nova-services.fr"], subject: "Nouveau RIB", headers: { spf: "pass", dkim: "none", dmarc: "fail" } });
    expect(p && "body" in p && p.body).toContain("nouvel IBAN");
    expect(p && "receivedAt" in p && p.receivedAt).toBe(new Date(1796472000000).toISOString());
  });
  it("adresse de réponse différente : gardée ; identique : ignorée", () => {
    expect(gmail.toPivot(message({}, { "Reply-To": "x@gmail.com" }))).toMatchObject({ replyTo: "x@gmail.com" });
    expect(gmail.toPivot(message({}, { "Reply-To": "elodie.faure@trr-transport.fr" }))).not.toHaveProperty("replyTo", expect.anything());
  });
  it("mail HTML seul : converti en texte, l'adresse réelle du lien est conservée", () => {
    const m = message();
    m.payload!.parts = [{ mimeType: "text/html", body: { data: b64('<style>p{}</style><p>Confirmez votre identité : <a href="https://faux-site.example/login">votre banque</a></p><script>x()</script>') } }];
    const p = gmail.toPivot(m);
    expect(p && "body" in p && p.body).toBe("Confirmez votre identité : votre banque (https://faux-site.example/login)");
  });
  it("mails envoyés, brouillons, indésirables et expéditeur illisible : ignorés", () => {
    for (const label of ["SENT", "DRAFT", "SPAM", "TRASH"]) expect(gmail.toPivot(message({ labelIds: [label] }))).toBeNull();
    expect(gmail.toPivot(message({}, { From: "pas une adresse" }))).toBeNull();
  });
  it("une pièce jointe en texte n'est pas prise pour le corps du mail", () => {
    const m = message();
    m.payload!.parts = [{ mimeType: "text/plain", filename: "note.txt", body: { data: b64("pièce jointe") } }, { mimeType: "text/plain", body: { data: b64("vrai texte") } }];
    const p = gmail.toPivot(m);
    expect(p && "body" in p && p.body).toBe("vrai texte");
  });
  it("aides", () => {
    expect(parseAddress("julien@nova-services.fr")).toEqual({ name: undefined, address: "julien@nova-services.fr" });
    expect(authResults(undefined)).toEqual({ spf: "none", dkim: "none", dmarc: "none" });
    expect(htmlToText("a&nbsp;&amp;&nbsp;b<br>c")).toBe("a & b\nc");
  });
});
