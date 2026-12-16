import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';

jest.mock('bcryptjs', () => ({
  compare: jest.fn().mockResolvedValue(true),
  hash: jest.fn().mockResolvedValue('hash'),
}));

const mockUser = {
  id: 'u1',
  name: 'Admin',
  email: 'admin@nexora.local',
  passwordHash: 'hash',
  role: Role.ADMIN,
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: { findUnique: jest.Mock; update: jest.Mock; create: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(mockUser),
        update: jest.fn().mockResolvedValue(mockUser),
        create: jest.fn().mockResolvedValue(mockUser),
      },
    };
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: { signAsync: jest.fn().mockResolvedValue('token') } },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  it('logs in a valid active user', async () => {
    const result = await service.login('ADMIN@nexora.local', 'password123');
    expect(result.user.email).toBe('admin@nexora.local');
    expect(result.accessToken).toBe('token');
  });

  it('rejects deactivated users', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...mockUser, isActive: false });
    await expect(service.login('admin@nexora.local', 'password123')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects missing users', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login('none@example.com', 'password123')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('registers new users as sales representatives and returns a session', async () => {
    const newUser = { ...mockUser, id: 'u2', name: 'New User', email: 'new@example.com', role: Role.SALES_REP };
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(newUser);

    const result = await service.register(' New User ', 'New@Example.com', 'a-long-password');

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: 'New User',
        email: 'new@example.com',
        passwordHash: 'hash',
        role: Role.SALES_REP,
      },
    });
    expect(result.user).toEqual({ id: 'u2', name: 'New User', email: 'new@example.com', role: Role.SALES_REP });
    expect(result.accessToken).toBe('token');
  });

  it('rejects duplicate registration emails', async () => {
    await expect(service.register('New User', 'admin@nexora.local', 'a-long-password'))
      .rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});
