import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';

describe('AuthRateLimitGuard', () => {
  it('limits repeated attempts for the same email and returns 429', () => {
    const guard = new AuthRateLimitGuard();
    const request = {
      ip: '192.0.2.10',
      socket: { remoteAddress: '192.0.2.10' },
      body: { email: 'user@example.com' },
    } as Request;
    const response = { setHeader: jest.fn() } as unknown as Response;
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      expect(guard.canActivate(context)).toBe(true);
    }

    let thrown: unknown;
    try {
      guard.canActivate(context);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(HttpException);
    expect((thrown as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(response.setHeader).toHaveBeenCalledWith('Retry-After', expect.any(String));
  });
});
