import { api } from './api';

import type {
  ReferralFormDefaults,
  ReferralFormOptions,
  ReferralFormRecord,
  ReferralFormResponse,
} from '../types/referral-form';

const BASE_URL = '/referral-forms';

class ReferralFormService {
  /** Client and all of their Referral forms. */
  async get(childId: number): Promise<ReferralFormResponse> {
    const response = await api.get<ReferralFormResponse>(`${BASE_URL}/${childId}`);
    return response.data;
  }

  /** Region for a new form. */
  async defaults(childId: number): Promise<ReferralFormDefaults> {
    const response = await api.get<ReferralFormDefaults>(`${BASE_URL}/${childId}/defaults`);
    return response.data;
  }

  async create(childId: number, payload: Record<string, unknown>): Promise<ReferralFormRecord> {
    const response = await api.post<ReferralFormRecord>(`${BASE_URL}/${childId}`, payload);
    return response.data;
  }

  async update(
    childId: number,
    id: number,
    payload: Record<string, unknown>,
  ): Promise<ReferralFormRecord> {
    const response = await api.put<ReferralFormRecord>(`${BASE_URL}/${childId}/${id}`, payload);
    return response.data;
  }

  async options(): Promise<ReferralFormOptions> {
    const response = await api.get<ReferralFormOptions>(`${BASE_URL}/lookups/options`);
    return response.data;
  }
}

export default new ReferralFormService();
