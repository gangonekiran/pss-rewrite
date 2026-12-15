import { getPool, sql } from "../../config/database.js";
import { bindColumn, pickColumns, quoteColumn } from "../../utils/sql-columns.js";
import {
  ETHNICITY_TABLE,
  REFERRAL_FORM_TABLE,
  REFERRAL_FORM_TYPE,
  REGION_TABLE,
  SAVED_COLUMNS,
  SUPERVISORY_UNION_TABLE,
} from "./referral-form.config.js";
import type {
  EthnicityOption,
  ReferralFormClient,
  ReferralFormRecord,
  SupervisoryUnionOption,
} from "./referral-form.types.js";

type SavedColumn = keyof typeof SAVED_COLUMNS;

export async function getClient(childId: number): Promise<ReferralFormClient | null> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ChildID", sql.Int, childId)
    .query(`
      SELECT
        ChildID,
        Region,
        LastName,
        FirstName,
        SS,
        DOB
      FROM dbo.stblPeople
      WHERE ChildID = @ChildID;
    `);
  return r.recordset[0] ?? null;
}

/** Newest referral first. */
export async function findByChildId(childId: number): Promise<ReferralFormRecord[]> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ChildID", sql.Int, childId)
    .query(`
      SELECT *
      FROM ${REFERRAL_FORM_TABLE}
      WHERE ChildID = @ChildID
      ORDER BY
        CASE WHEN FormDate IS NULL THEN 1 ELSE 0 END,
        FormDate DESC,
        ID DESC;
    `);
  return r.recordset;
}

export async function findOne(childId: number, id: number): Promise<ReferralFormRecord | null> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ChildID", sql.Int, childId)
    .input("ID", sql.Int, id)
    .query(`
      SELECT *
      FROM ${REFERRAL_FORM_TABLE}
      WHERE ChildID = @ChildID
        AND ID = @ID;
    `);
  return r.recordset[0] ?? null;
}

export async function insert(childId: number, payload: ReferralFormRecord) {
  const pool = await getPool();
  const data = pickColumns(payload, SAVED_COLUMNS);
  const keys = Object.keys(data);

  const req = pool
    .request()
    .input("ChildID", sql.Int, childId)
    .input("FormType", sql.NVarChar(12), REFERRAL_FORM_TYPE);

  for (const k of keys) bindColumn(req, k, data[k], SAVED_COLUMNS[k as SavedColumn]);

  const columns = ["[ChildID]", "[FormType]", ...keys.map(quoteColumn)].join(",");
  const values = ["@ChildID", "@FormType", ...keys.map((k) => `@${k}`)].join(",");

  const result = await req.query(`
    INSERT INTO ${REFERRAL_FORM_TABLE} (${columns})
    OUTPUT INSERTED.ID
    VALUES (${values});
  `);

  const id = Number(result.recordset[0]?.ID);
  if (!id) throw new Error("Referral Form was inserted but no ID was returned");

  return findOne(childId, id);
}

export async function update(childId: number, id: number, payload: ReferralFormRecord) {
  const pool = await getPool();
  const data = pickColumns(payload, SAVED_COLUMNS);
  const keys = Object.keys(data);

  if (!keys.length) return findOne(childId, id);

  const req = pool
    .request()
    .input("ChildID", sql.Int, childId)
    .input("ID", sql.Int, id);

  for (const k of keys) bindColumn(req, k, data[k], SAVED_COLUMNS[k as SavedColumn]);

  const sets = keys.map((k) => `${quoteColumn(k)}=@${k}`).join(",");

  await req.query(`
    UPDATE ${REFERRAL_FORM_TABLE}
    SET
      ${sets},
      [LastUpdateDate] = GETDATE(),
      [LastUpdateUser] = SUSER_SNAME()
    WHERE ChildID = @ChildID
      AND ID = @ID;
  `);

  return findOne(childId, id);
}

export async function remove(childId: number, id: number) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ChildID", sql.Int, childId)
    .input("ID", sql.Int, id)
    .query(`
      DELETE FROM ${REFERRAL_FORM_TABLE}
      WHERE ChildID = @ChildID
        AND ID = @ID;

      SELECT @@ROWCOUNT AS Affected;
    `);
  return Number(r.recordset[0]?.Affected ?? 0) > 0;
}

/** Region of the child's latest Referral form. */
export async function findLatestRegion(childId: number): Promise<number | null> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ChildID", sql.Int, childId)
    .query(`
      SELECT TOP 1 Region
      FROM ${REFERRAL_FORM_TABLE}
      WHERE ChildID = @ChildID AND Region IS NOT NULL
      ORDER BY COALESCE(ReReferralDate, ReferralDate, FormDate) DESC, ID DESC;
    `);
  const region = r.recordset[0]?.Region;
  return region === null || region === undefined ? null : Number(region);
}

/** True when the region exists in stblReportingRegion (active or not, so older forms keep theirs). */
export async function regionExists(regionId: number): Promise<boolean> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ID", sql.Int, regionId)
    .query(`
      SELECT COUNT(*) AS Found
      FROM ${REGION_TABLE}
      WHERE ID = @ID;
    `);
  return Number(r.recordset[0]?.Found ?? 0) > 0;
}

export async function ethnicityExists(ethnicityId: number): Promise<boolean> {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("ID", sql.Int, ethnicityId)
    .query(`
      SELECT COUNT(*) AS Found
      FROM ${ETHNICITY_TABLE}
      WHERE ID = @ID;
    `);
  return Number(r.recordset[0]?.Found ?? 0) > 0;
}

/** Every supervisory union, inactive ones included so older forms can show theirs. */
export async function findSupervisoryUnions(): Promise<SupervisoryUnionOption[]> {
  const pool = await getPool();
  const r = await pool.request().query(`
    SELECT SU_id AS code, SUName AS label, CAST(ISNULL(Inactive, 0) AS bit) AS inactive
    FROM ${SUPERVISORY_UNION_TABLE}
    ORDER BY SortOrder, SUName;
  `);
  return r.recordset;
}

export async function findEthnicities(): Promise<EthnicityOption[]> {
  const pool = await getPool();
  const r = await pool.request().query(`
    SELECT ID AS code, Ethnicity AS label
    FROM ${ETHNICITY_TABLE}
    ORDER BY ID;
  `);
  return r.recordset;
}
