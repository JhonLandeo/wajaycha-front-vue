import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { validationErrorsOf } from '@/utils/apiErrors';

const failure = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() }
  } as AxiosResponse);

describe('validationErrorsOf', () => {
  it('keeps the first message of every field of a 422', () => {
    const error = failure(422, {
      message: 'La unidad no coincide con la unidad canonica del producto.',
      errors: {
        unit: ['La unidad no coincide con la unidad canonica del producto.', 'otra'],
        quantity: ['El campo quantity es obligatorio.']
      }
    });

    expect(validationErrorsOf(error)).toEqual({
      unit: 'La unidad no coincide con la unidad canonica del producto.',
      quantity: 'El campo quantity es obligatorio.'
    });
  });

  it('is empty for a 422 that carries no field errors', () => {
    expect(validationErrorsOf(failure(422, { message: 'Algo' }))).toEqual({});
  });

  it('is empty for any other status, even when a body looks like validation', () => {
    expect(validationErrorsOf(failure(500, { errors: { name: ['x'] } }))).toEqual({});
  });

  it('is empty for something that is not an HTTP failure', () => {
    expect(validationErrorsOf(new Error('boom'))).toEqual({});
    expect(validationErrorsOf(undefined)).toEqual({});
  });

  it('skips a field whose list of messages is empty', () => {
    expect(validationErrorsOf(failure(422, { errors: { name: [], unit: ['mal'] } }))).toEqual({
      unit: 'mal'
    });
  });
});
