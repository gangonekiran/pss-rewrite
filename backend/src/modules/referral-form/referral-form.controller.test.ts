import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequest, createResponse } from 'node-mocks-http';

import * as service from './referral-form.service.js';
import {
  create,
  defaults,
  get,
  getOne,
  options,
  remove,
  update,
} from './referral-form.controller.js';

vi.mock('./referral-form.service.js', () => ({
  get: vi.fn(),
  getOne: vi.fn(),
  defaults: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  lookups: { options: vi.fn() },
}));

const form = { ID: 10, ChildID: 123, Region: 3 };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Referral Form Controller', () => {
  it('get returns the client and their forms', async () => {
    const data = {
      client: { ChildID: 123, Region: 1, LastName: null, FirstName: null, SS: null, DOB: null },
      forms: [form],
    };
    vi.mocked(service.get).mockResolvedValue(data);
    const res = createResponse();

    await get(createRequest({ params: { childId: '123' } }), res);

    expect(service.get).toHaveBeenCalledWith('123');
    expect(res._getJSONData()).toEqual(data);
  });

  it('getOne returns the form', async () => {
    vi.mocked(service.getOne).mockResolvedValue(form);
    const res = createResponse();

    await getOne(createRequest({ params: { childId: '123', id: '10' } }), res);

    expect(service.getOne).toHaveBeenCalledWith('123', '10');
    expect(res._getJSONData()).toEqual(form);
  });

  it('defaults returns the prefill values', async () => {
    vi.mocked(service.defaults).mockResolvedValue({ Region: 3 });
    const res = createResponse();

    await defaults(createRequest({ params: { childId: '123' } }), res);

    expect(service.defaults).toHaveBeenCalledWith('123');
    expect(res._getJSONData()).toEqual({ Region: 3 });
  });

  it('create returns 201 with the saved form', async () => {
    vi.mocked(service.create).mockResolvedValue(form);
    const res = createResponse();

    await create(createRequest({ params: { childId: '123' }, body: { Region: 3 } }), res);

    expect(service.create).toHaveBeenCalledWith('123', { Region: 3 });
    expect(res.statusCode).toBe(201);
    expect(res._getJSONData()).toEqual(form);
  });

  it('create passes an empty body when there is none', async () => {
    vi.mocked(service.create).mockResolvedValue(form);
    const req = createRequest({ params: { childId: '123' } });
    req.body = undefined;

    await create(req, createResponse());

    expect(service.create).toHaveBeenCalledWith('123', {});
  });

  it('update returns the saved form', async () => {
    vi.mocked(service.update).mockResolvedValue(form);
    const res = createResponse();

    await update(
      createRequest({ params: { childId: '123', id: '10' }, body: { Region: 4 } }),
      res,
    );

    expect(service.update).toHaveBeenCalledWith('123', '10', { Region: 4 });
    expect(res._getJSONData()).toEqual(form);
  });

  it('update passes an empty body when there is none', async () => {
    vi.mocked(service.update).mockResolvedValue(form);
    const req = createRequest({ params: { childId: '123', id: '10' } });
    req.body = undefined;

    await update(req, createResponse());

    expect(service.update).toHaveBeenCalledWith('123', '10', {});
  });

  it('remove returns success', async () => {
    vi.mocked(service.remove).mockResolvedValue({ success: true });
    const res = createResponse();

    await remove(createRequest({ params: { childId: '123', id: '10' } }), res);

    expect(service.remove).toHaveBeenCalledWith('123', '10');
    expect(res._getJSONData()).toEqual({ success: true });
  });

  it('options returns the option lists', async () => {
    const lists = { svcCordType: [] } as unknown as Awaited<
      ReturnType<typeof service.lookups.options>
    >;
    vi.mocked(service.lookups.options).mockResolvedValue(lists);
    const res = createResponse();

    await options(createRequest(), res);

    expect(res._getJSONData()).toEqual({ svcCordType: [] });
  });
});
