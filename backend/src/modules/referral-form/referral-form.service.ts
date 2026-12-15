import {
  CSHN,
  CUSTODY,
  EDUCATIONAL_SURROGATE,
  LANGUAGE,
  REFERRAL_SOURCES,
  REFERRING_CONCERNS,
  SVC_CORD_TYPE,
  YES_NO,
} from "./referral-form.config.js";
import * as repository from "./referral-form.repository.js";
import {
  applyFormDate,
  clearDependents,
  error,
  normalizePayload,
  validateRecord,
} from "./referral-form.rules.js";
import type {
  ReferralFormClient,
  ReferralFormDefaults,
  ReferralFormRecord,
} from "./referral-form.types.js";

function int(value: unknown, name: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) error(`${name} must be a positive integer`);
  return n;
}

/**
 * Region and Ethnicity must exist in their lookup tables. Only checked when the
 * value is new or changed, so an older form whose saved value no longer exists
 * can still be saved.
 */
async function checkLookups(p: ReferralFormRecord, existing: ReferralFormRecord = {}) {
  if (p.Region !== undefined && p.Region !== null && p.Region !== existing.Region) {
    if (!(await repository.regionExists(p.Region as number))) {
      error("Region must be one of the reporting regions");
    }
  }
  if (p.Ethnicity !== undefined && p.Ethnicity !== null && p.Ethnicity !== existing.Ethnicity) {
    if (!(await repository.ethnicityExists(p.Ethnicity as number))) {
      error("Ethnicity must be one of the listed options");
    }
  }
}

async function child(childId: number): Promise<ReferralFormClient> {
  const c = await repository.getClient(childId);
  if (!c) error("Client not found", 404);
  return c;
}

export async function get(childIdRaw: unknown) {
  const childId = int(childIdRaw, "ChildID");
  const client = await child(childId);
  const forms = await repository.findByChildId(childId);
  return { client, forms };
}

export async function getOne(childIdRaw: unknown, idRaw: unknown) {
  const childId = int(childIdRaw, "ChildID");
  const id = int(idRaw, "ID");
  await child(childId);
  const form = await repository.findOne(childId, id);
  if (!form) error("Referral Form not found", 404);
  return form;
}

export async function create(childIdRaw: unknown, raw: ReferralFormRecord) {
  const childId = int(childIdRaw, "ChildID");
  const client = await child(childId);

  const p = normalizePayload(raw);
  await checkLookups(p);
  clearDependents(p);
  applyFormDate(p);

  validateRecord(p, client.DOB);

  const saved = await repository.insert(childId, p);
  if (!saved) error("Referral Form could not be read back after saving", 500);
  return saved;
}

export async function update(childIdRaw: unknown, idRaw: unknown, raw: ReferralFormRecord) {
  const childId = int(childIdRaw, "ChildID");
  const id = int(idRaw, "ID");
  const client = await child(childId);

  const existing = await repository.findOne(childId, id);
  if (!existing) error("Referral Form not found", 404);

  const p = normalizePayload(raw);
  await checkLookups(p, existing);
  clearDependents(p, existing);
  applyFormDate(p, existing);

  validateRecord({ ...existing, ...p }, client.DOB);

  const saved = await repository.update(childId, id, p);
  if (!saved) error("Referral Form not found", 404);
  return saved;
}

export async function remove(childIdRaw: unknown, idRaw: unknown) {
  const childId = int(childIdRaw, "ChildID");
  const id = int(idRaw, "ID");
  await child(childId);
  if (!(await repository.remove(childId, id))) error("Referral Form not found", 404);
  return { success: true };
}

/** Values to start a new Referral form with: the region of the latest Referral form, then the client's. */
export async function defaults(childIdRaw: unknown): Promise<ReferralFormDefaults> {
  const childId = int(childIdRaw, "ChildID");
  const client = await child(childId);
  const region = await repository.findLatestRegion(childId);
  return { Region: region ?? client.Region ?? null };
}

export const lookups = {
  options: async () => {
    const [ethnicity, supervisoryUnions] = await Promise.all([
      repository.findEthnicities(),
      repository.findSupervisoryUnions(),
    ]);
    return {
      svcCordType: SVC_CORD_TYPE,
      language: LANGUAGE,
      yesNo: YES_NO,
      custody: CUSTODY,
      educationalSurrogate: EDUCATIONAL_SURROGATE,
      cshn: CSHN,
      ethnicity,
      supervisoryUnions,
      referralSources: REFERRAL_SOURCES,
      referringConcerns: REFERRING_CONCERNS,
    };
  },
};
