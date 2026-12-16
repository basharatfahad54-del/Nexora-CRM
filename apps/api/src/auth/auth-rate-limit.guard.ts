import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Request, Response } from 'express';

type AttemptWindow = { count: number; resetAt: number };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_IP_ATTEMPTS = 60;
const MAX_IDENTITY_ATTEMPTS = 8;
const MAX_TRACKED_KEYS = 20_000;

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly attempts = new Map<string, AttemptWindow>();
  private checks = 0;

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const now = Date.now();
    const ip = request.ip || request.socket.remoteAddress || 'unknown';
    const body = request.body;
    const email =
      body && typeof body === 'object' && 'email' in body && typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';
    const identity = email ? createHash('sha256').update(email).digest('hex') : 'missing-email';

    this.checks += 1;
    if (this.checks % 100 === 0) this.removeExpired(now);

    const blockedUntil =
      this.consume(`ip:${ip}`, MAX_IP_ATTEMPTS, now) ??
      this.consume(`identity:${identity}`, MAX_IDENTITY_ATTEMPTS, now);
    if (blockedUntil !== undefined) {
      response.setHeader('Retry-After', String(Math.max(1, Math.ceil((blockedUntil - now) / 1000))));
      throw new HttpException('Too many authentication attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }

    return true;
  }

  private consume(key: string, limit: number, now: number): number | undefined {
    const current = this.attempts.get(key);
    if (current && current.resetAt > now) {
      if (current.count >= limit) return current.resetAt;
      current.count += 1;
      return undefined;
    }

    if (this.attempts.size >= MAX_TRACKED_KEYS) this.removeExpired(now);
    if (this.attempts.size >= MAX_TRACKED_KEYS) return now + WINDOW_MS;

    this.attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return undefined;
  }

  private removeExpired(now: number): void {
    for (const [key, window] of this.attempts) {
      if (window.resetAt <= now) this.attempts.delete(key);
    }
  }
}
