import { describe, expect, it } from 'vitest';
import { MailDeliveryError } from '.';

describe('MailDeliveryError', () => {
  it('keeps the codes and drops the server reply, which may name the recipient', () => {
    const reply = Object.assign(new Error('550 <ana@example.test> unknown'), {
      code: 'EENVELOPE',
      responseCode: 550,
      response: '550 <ana@example.test> unknown',
    });

    const error = new MailDeliveryError(reply);

    expect(error.message).toBe('Mail delivery failed (EENVELOPE, 550).');
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain('ana@');
  });

  it.each([undefined, new Error('x'), { code: 'a b@c' }])('accepts any failure', (cause) => {
    expect(new MailDeliveryError(cause).message).toBe('Mail delivery failed (unknown reason).');
  });
});
