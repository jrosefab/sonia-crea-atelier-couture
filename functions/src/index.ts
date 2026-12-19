import {createHash} from "node:crypto";
import {initializeApp} from "firebase-admin/app";
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {logger} from "firebase-functions";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {validateContact} from "./contact.js";

initializeApp();
const db = getFirestore();

export const submitContact = onCall({
  region: "europe-west1",
  maxInstances: 3,
  enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== "true",
}, async (request) => {
  let data;
  try {
    data = validateContact(request.data);
  } catch (error) {
    throw new HttpsError("invalid-argument",
      error instanceof Error ? error.message : "Demande invalide.");
  }

  const now = Date.now();
  const hour = Math.floor(now / 3600000);
  const fingerprint = createHash("sha256")
    .update(`${hour}:${request.rawRequest.ip ?? "unknown"}`)
    .digest("hex");
  const rateRef = db.doc(`contactLimits/${fingerprint}`);
  const contactRef = db.doc(`contacts/${data.requestId}`);

  try {
    await db.runTransaction(async (transaction) => {
      const [existing, limit] = await Promise.all([
        transaction.get(contactRef), transaction.get(rateRef),
      ]);
      if (existing.exists) return;
      const count: unknown = limit.data()?.count;
      if (typeof count === "number" && count >= 5) {
        throw new HttpsError("resource-exhausted",
          "Trop de demandes. Veuillez réessayer dans une heure.");
      }
      const {website, requestId, ...contact} = data;
      void website;
      void requestId;
      transaction.create(contactRef, {
        ...contact,
        status: "new",
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.set(rateRef, {
        count: typeof count === "number" ? count + 1 : 1,
        expiresAt: Timestamp.fromMillis(now + 86400000),
      });
    });
    return {received: true};
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    logger.error("Contact persistence failed", error);
    throw new HttpsError("internal",
      "Votre demande n'a pas pu être enregistrée. Veuillez réessayer.");
  }
});
