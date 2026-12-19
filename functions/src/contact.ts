export const SERVICES = [
  "Création traditionnelle",
  "Mariage",
  "Anniversaire",
  "Baptême",
  "Robe de cérémonie",
  "Retouches et ajustements",
  "Correction de défauts",
  "Ourlets",
  "Autre projet couture",
] as const;

export type Service = (typeof SERVICES)[number]

export interface ContactData {
  name: string
  email: string
  phone: string
  service: Service
  budget: number
  date: string
  message: string
  consent: true
  website: string
  requestId: string
}

/**
 * Validates and trims a bounded form field.
 * @param {unknown} value Incoming field.
 * @param {string} label Human-readable field name.
 * @param {number} min Minimum length.
 * @param {number} max Maximum length.
 * @return {string} Validated field.
 */
function text(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== "string" ||
      value.trim().length < min || value.trim().length > max) {
    throw new Error(`${label} : entre ${min} et ${max} caractères attendus.`);
  }
  return value.trim();
}

/**
 * Validates the public contact payload before persistence.
 * @param {unknown} value Incoming payload.
 * @return {ContactData} Validated contact.
 */
export function validateContact(value: unknown): ContactData {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Demande invalide.");
  }
  const data = value as Record<string, unknown>;
  const name = text(data.name, "Nom", 2, 100);
  const email = text(data.email, "Adresse e-mail", 3, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Adresse e-mail invalide.");
  }
  const phone = text(data.phone, "Téléphone", 0, 30);
  if (phone && !/^[+\d\s().-]{6,30}$/.test(phone)) {
    throw new Error("Numéro de téléphone invalide.");
  }
  if (!SERVICES.includes(data.service as Service)) {
    throw new Error("Veuillez choisir une prestation.");
  }
  if (typeof data.budget !== "number" || !Number.isFinite(data.budget) ||
      data.budget < 0 || data.budget > 100000 ||
      Math.abs(data.budget * 100 - Math.round(data.budget * 100)) > 0.00001) {
    throw new Error("Le budget doit être compris entre 0 et 100 000 €, " +
      "avec deux décimales maximum.");
  }
  const date = text(data.date, "Date", 0, 10);
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)) {
    throw new Error("Date invalide.");
  }
  const message = text(data.message, "Description du projet", 10, 3000);
  if (data.consent !== true) {
    throw new Error("Votre accord est nécessaire pour traiter cette demande.");
  }
  if (data.website !== "") {
    throw new Error("Demande refusée par la protection anti-spam.");
  }
  const uuidV4 =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (typeof data.requestId !== "string" || !uuidV4.test(data.requestId)) {
    throw new Error("Identifiant de demande invalide.");
  }
  return {
    name, email, phone, service: data.service as Service, budget: data.budget,
    date, message, consent: true, website: "", requestId: data.requestId,
  };
}
