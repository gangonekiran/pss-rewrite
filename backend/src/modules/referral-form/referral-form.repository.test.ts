import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPool } from '../../config/database.js';
import {
  ethnicityExists,
  findByChildId,
  findEthnicities,
  findSupervisoryUnions,
  findLatestRegion,
  findOne,
  getClient,
  insert,
  regionExists,
  remove,
  update,
} from './referral-form.repository.js';

vi.mock('../../config/database.js', () => ({
  getPool: vi.fn(),
  sql: {
    Int: 'Int',
    Bit: 'Bit',
    NVarChar: (length: number) => `NVarChar(${length})`,
    MAX: 'MAX',
  },
}));

const mockInput = vi.fn();
const mockQuery = vi.fn();

const mockRequest = {
  input: mockInput,
  query: mockQuery,
};

function sqlText(call = 0): string {
  return mockQuery.mock.calls[call][0];
}

beforeEach(() => {
  vi.clearAllMocks();

  mockInput.mockReturnValue(mockRequest);

  vi.mocked(getPool).mockReturnValue({
    request: () => mockRequest,
  } as unknown as ReturnType<typeof getPool>);
});

describe('Referral Form Repository - getClient', () => {
  it('returns the client from stblPeople', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ ChildID: 123 }] });

    expect(await getClient(123)).toEqual({ ChildID: 123 });
    expect(mockInput).toHaveBeenCalledWith('ChildID', 'Int', 123);
    expect(sqlText()).toContain('FROM dbo.stblPeople');
  });

  it('returns null when the client is not found', async () => {
    mockQuery.mockResolvedValue({ recordset: [] });

    expect(await getClient(999)).toBeNull();
  });
});

describe('Referral Form Repository - findByChildId', () => {
  it('returns the forms, newest first', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ ID: 2 }, { ID: 1 }] });

    expect(await findByChildId(123)).toEqual([{ ID: 2 }, { ID: 1 }]);
    expect(sqlText()).toContain('FROM dbo.stblReferralForm');
    expect(sqlText()).toMatch(/FormDate DESC,\s*ID DESC/);
  });
});

describe('Referral Form Repository - findOne', () => {
  it('returns the form for the child', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ ID: 10 }] });

    expect(await findOne(123, 10)).toEqual({ ID: 10 });
    expect(mockInput).toHaveBeenCalledWith('ChildID', 'Int', 123);
    expect(mockInput).toHaveBeenCalledWith('ID', 'Int', 10);
    expect(sqlText()).toMatch(/WHERE ChildID = @ChildID\s+AND ID = @ID/);
  });

  it('returns null when the form is not found', async () => {
    mockQuery.mockResolvedValue({ recordset: [] });

    expect(await findOne(123, 99)).toBeNull();
  });
});

describe('Referral Form Repository - insert', () => {
  it('inserts the saved columns with FormType Referral and reads the form back', async () => {
    mockQuery
      .mockResolvedValueOnce({ recordset: [{ ID: 10 }] })
      .mockResolvedValueOnce({ recordset: [{ ID: 10, Region: 3 }] });

    const saved = await insert(123, {
      Region: 3,
      ReferralDate: '2026-02-02',
      FormDate: '2026-02-02',
      RefSrcFamily: true,
      SUName: 'North',
      Junk: 'x',
    });

    expect(saved).toEqual({ ID: 10, Region: 3 });
    expect(mockInput).toHaveBeenCalledWith('FormType', 'NVarChar(12)', 'Referral');
    expect(mockInput).toHaveBeenCalledWith('Region', 'Int', 3);
    expect(mockInput).toHaveBeenCalledWith('ReferralDate', 'NVarChar(10)', '2026-02-02');
    expect(mockInput).toHaveBeenCalledWith('FormDate', 'NVarChar(10)', '2026-02-02');
    expect(mockInput).toHaveBeenCalledWith('RefSrcFamily', 'Bit', true);
    expect(mockInput).toHaveBeenCalledWith('SUName', 'NVarChar(50)', 'North');
    expect(mockInput).not.toHaveBeenCalledWith('Junk', expect.anything(), expect.anything());
    expect(sqlText()).toContain('INSERT INTO dbo.stblReferralForm');
    expect(sqlText()).toContain('[ChildID],[FormType],[Region],[ReferralDate],[FormDate]');
    expect(sqlText()).toContain('OUTPUT INSERTED.ID');
  });

  it('binds CAPTAReferral as an int', async () => {
    mockQuery
      .mockResolvedValueOnce({ recordset: [{ ID: 10 }] })
      .mockResolvedValueOnce({ recordset: [{ ID: 10 }] });

    await insert(123, { CAPTAReferral: -1 });

    expect(mockInput).toHaveBeenCalledWith('CAPTAReferral', 'Int', -1);
  });

  it('throws when no ID comes back', async () => {
    mockQuery.mockResolvedValueOnce({ recordset: [] });

    await expect(insert(123, { Region: 3 })).rejects.toThrow(
      'Referral Form was inserted but no ID was returned',
    );
  });
});

describe('Referral Form Repository - update', () => {
  it('updates the given columns and the audit columns', async () => {
    mockQuery
      .mockResolvedValueOnce({ recordset: [] })
      .mockResolvedValueOnce({ recordset: [{ ID: 10, Region: 4 }] });

    expect(await update(123, 10, { Region: 4, RefConOtherDesc: null })).toEqual({
      ID: 10,
      Region: 4,
    });
    expect(sqlText()).toContain('UPDATE dbo.stblReferralForm');
    expect(sqlText()).toContain('[Region]=@Region,[RefConOtherDesc]=@RefConOtherDesc');
    expect(sqlText()).toContain('[LastUpdateUser] = SUSER_SNAME()');
    expect(sqlText()).toMatch(/WHERE ChildID = @ChildID\s+AND ID = @ID/);
  });

  it('only reads the form back when there is nothing to update', async () => {
    mockQuery.mockResolvedValueOnce({ recordset: [{ ID: 10 }] });

    expect(await update(123, 10, { Junk: 1 })).toEqual({ ID: 10 });
    expect(mockQuery).toHaveBeenCalledTimes(1);
    expect(sqlText()).toContain('SELECT *');
  });
});

describe('Referral Form Repository - remove', () => {
  it('returns true when a row was deleted', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ Affected: 1 }] });

    expect(await remove(123, 10)).toBe(true);
    expect(sqlText()).toContain('DELETE FROM dbo.stblReferralForm');
  });

  it('returns false when nothing was deleted', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ Affected: 0 }] });

    expect(await remove(123, 10)).toBe(false);
  });

  it('returns false when no count comes back', async () => {
    mockQuery.mockResolvedValue({ recordset: [] });

    expect(await remove(123, 10)).toBe(false);
  });
});

describe('Referral Form Repository - findLatestRegion', () => {
  it('returns the region of the latest referral', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ Region: '4' }] });

    expect(await findLatestRegion(123)).toBe(4);
    expect(sqlText()).toContain('FROM dbo.stblReferralForm');
    expect(sqlText()).toContain('ORDER BY COALESCE(ReReferralDate, ReferralDate, FormDate) DESC');
  });

  it.each([[[]], [[{ Region: null }]]])('returns null for %j', async (recordset) => {
    mockQuery.mockResolvedValue({ recordset });

    expect(await findLatestRegion(123)).toBeNull();
  });
});

describe('Referral Form Repository - lookups', () => {
  it('regionExists checks stblReportingRegion', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ Found: 1 }] });

    expect(await regionExists(3)).toBe(true);
    expect(sqlText()).toContain('FROM dbo.stblReportingRegion');
  });

  it('ethnicityExists checks slstEthnicity', async () => {
    mockQuery.mockResolvedValueOnce({ recordset: [{ Found: 0 }] }).mockResolvedValueOnce({
      recordset: [],
    });

    expect(await ethnicityExists(9)).toBe(false);
    expect(await ethnicityExists(9)).toBe(false);
    expect(sqlText()).toContain('FROM dbo.slstEthnicity');
  });

  it('regionExists returns false when no count comes back', async () => {
    mockQuery.mockResolvedValue({ recordset: [] });

    expect(await regionExists(3)).toBe(false);
  });

  it('findEthnicities returns the code and label of each ethnicity', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ code: 1, label: 'Asian' }] });

    expect(await findEthnicities()).toEqual([{ code: 1, label: 'Asian' }]);
    expect(sqlText()).toContain('SELECT ID AS code, Ethnicity AS label');
  });

  it('findSupervisoryUnions returns every union in sort order, inactive ones flagged', async () => {
    mockQuery.mockResolvedValue({ recordset: [{ code: 9001, label: 'North', inactive: false }] });

    expect(await findSupervisoryUnions()).toEqual([{ code: 9001, label: 'North', inactive: false }]);
    expect(sqlText()).toContain('FROM dbo.slstSU');
    expect(sqlText()).toContain('ORDER BY SortOrder, SUName');
  });
});
