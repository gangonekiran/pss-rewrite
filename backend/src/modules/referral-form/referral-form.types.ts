export type ReferralFormRecord = Record<string, unknown>;

export interface ReferralFormClient {
  ChildID: number;
  Region: number | null;
  LastName: string | null;
  FirstName: string | null;
  SS: string | null;
  DOB: string | null;
}

/** Values a new Referral form starts with. */
export interface ReferralFormDefaults {
  Region: number | null;
}

export interface EthnicityOption {
  code: number;
  label: string;
}

export interface SupervisoryUnionOption {
  code: number;
  label: string;
  inactive: boolean;
}
