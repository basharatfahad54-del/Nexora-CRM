import { AuthUser } from './interfaces/auth-user';

type OwnershipScope = {
  ownerId?: string;
  assignedToId?: string;
};

/**
 * Ownership scope for the single-workspace MVP.
 * Admin and Sales Manager can access all records.
 * Sales Representative can access only records they own or are assigned.
 */
export function ownershipWhere(
  user: AuthUser,
  field: 'ownerId' | 'assignedToId',
): OwnershipScope {
  if (user.role === 'ADMIN' || user.role === 'SALES_MANAGER') return {};
  return { [field]: user.id };
}

export function paginated<T>(data: T[], total: number, page: number, pageSize: number) {
  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}
