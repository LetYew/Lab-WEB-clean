import type { Role } from './cart.types';
export const canEdit = (role: Role) => role !== 'guest';
export const canDelete = (role: Role) => role !== 'guest';
