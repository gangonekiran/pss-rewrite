import {
  COLUMNS,
  DEPENDENT_TEXT,
  LANGUAGE,
  REFERRAL_SOURCES,
  SVC_CORD_TYPE,
  type WritableColumn,
} from "./referral-form.config.js";
import type { ReferralFormRecord } from "./referral-form.types.js";
import {
  error,
  isBlank,
  parseBit,
  parseDate,
  parseInt32,
  parseText,
  toIsoDate,
} from "../../utils/form-values.js";

export { error, toIsoDate };

const columnNames = new Set<string>(Object.keys(COLUMNS));

/** Access Yes/No: -1 Yes, 0 No, NULL no answer. */
function parseYesNo(value: unknown, field: string): number | null {
  if (isBlank(value)) return null;
  if (value === true) return -1;
  if (value === false) return 0;
  const s = String(value).trim().toLowerCase();
  if (["-1", "1", "yes", "true"].includes(s)) return -1;
  if (["0", "no", "false"].includes(s)) return 0;
  error(`${field} must be Yes or No`);
}

function checkCode(value: unknown, field: string, options: readonly { code: number }[]) {
  if (value === null || value === undefined) return;
  if (!options.some((o) => o.code === value)) {
    error(`${field} has an unknown value: ${String(value)}`);
  }
}

/**
 * Turns a raw request body into column → typed value.
 * Unknown keys, ID, ChildID, FormDate, FormType and the audit columns are dropped.
 * Only keys present in the body are returned, so it works for partial updates.
 */
export function normalizePayload(raw: ReferralFormRecord): ReferralFormRecord {
  const out: ReferralFormRecord = {};

  for (const [key, value] of Object.entries(raw ?? {})) {
    if (!columnNames.has(key) || value === undefined) continue;
    const spec: { kind: string; max?: number } = COLUMNS[key as WritableColumn];

    switch (spec.kind) {
      case "date":
        out[key] = parseDate(value, key);
        break;
      case "int":
        out[key] = parseInt32(value, key);
        break;
      case "yesNo":
        out[key] = parseYesNo(value, key);
        break;
      case "bit":
        out[key] = parseBit(value, key);
        break;
      default:
        out[key] = parseText(value, key, spec.max);
    }
  }

  checkCode(out.SvcCordType, "SvcCordType", SVC_CORD_TYPE);
  checkCode(out.PrimaryLanguage, "PrimaryLanguage", LANGUAGE);
  checkCode(out.SecondaryLanguage, "SecondaryLanguage", LANGUAGE);

  return out;
}

/** True when the field the text depends on has the value that makes it apply. */
function applies(record: ReferralFormRecord, when: { column: string; equals: number | boolean }) {
  const value = record[when.column];
  // bit columns come back from SQL Server as booleans, but may be stored as 1.
  if (typeof when.equals === "boolean") return Boolean(value) === when.equals;
  return value === when.equals;
}

/**
 * Clears free text that no longer applies, e.g. the Other description when
 * Other is unchecked. Checked against the merged record, so a partial update
 * that only changes the parent field still clears the saved text.
 */
export function clearDependents(p: ReferralFormRecord, existing: ReferralFormRecord = {}) {
  const merged = { ...existing, ...p };
  for (const dep of DEPENDENT_TEXT) {
    if (!applies(merged, dep.when) && !isBlank(merged[dep.column])) p[dep.column] = null;
  }
}

/**
 * The loop views read FormDate as the referral date, so it follows the
 * Re-referral Date, or the Referral Date when there is none.
 */
export function applyFormDate(p: ReferralFormRecord, existing: ReferralFormRecord = {}) {
  if (p.ReferralDate === undefined && p.ReReferralDate === undefined) return;
  const merged = { ...existing, ...p };
  p.FormDate = toIsoDate(merged.ReReferralDate) ?? toIsoDate(merged.ReferralDate);
}

/** Cross-field rules, run on the merged record (existing + changes). */
export function validateRecord(record: ReferralFormRecord, dobRaw: unknown) {
  const dob = toIsoDate(dobRaw);
  const referral = toIsoDate(record.ReferralDate);
  const reReferral = toIsoDate(record.ReReferralDate);

  if (record.Region === undefined || record.Region === null) error("Region must be selected");
  if (!referral) error("Date of Referral is required");

  if (dob && referral < dob) error("Date of Referral cannot be before Date of Birth");
  if (reReferral && reReferral < referral) {
    error("Re-referral Date cannot be before the Date of Referral");
  }

  if (!REFERRAL_SOURCES.some((s) => Boolean(record[s.column]))) {
    error("Select at least one Source of Referral");
  }

  for (const dep of DEPENDENT_TEXT) {
    if (applies(record, dep.when) && isBlank(record[dep.column])) error(dep.message);
  }
}
