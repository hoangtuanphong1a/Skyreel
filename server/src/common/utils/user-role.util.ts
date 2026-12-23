import { UserRole } from '@prisma/client';

export type ActorContext = {
  id: number;
  role: UserRole;
  username?: string;
};

export function isStaffRole(role: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.SUPERADMIN;
}

export function canActorManageTarget(
  actor: ActorContext | undefined,
  target: { id: number; role: UserRole },
): boolean {
  if (!actor || actor.id === target.id) {
    return false;
  }

  if (target.role === UserRole.SUPERADMIN) {
    return false;
  }

  if (actor.role === UserRole.SUPERADMIN) {
    return true;
  }

  if (actor.role === UserRole.ADMIN) {
    return target.role === UserRole.USER;
  }

  return false;
}

export function canActorAssignRole(
  actor: ActorContext | undefined,
  target: { id: number; role: UserRole },
  nextRole: UserRole,
): boolean {
  if (!actor || actor.id === target.id) {
    return false;
  }

  if (nextRole === UserRole.SUPERADMIN) {
    return false;
  }

  if (target.role === UserRole.SUPERADMIN) {
    return false;
  }

  if (actor.role === UserRole.SUPERADMIN) {
    return nextRole === UserRole.USER || nextRole === UserRole.ADMIN;
  }

  return false;
}

export function canActorViewTarget(
  actor: ActorContext | undefined,
  target: { role: UserRole },
): boolean {
  if (actor?.role === UserRole.SUPERADMIN) {
    return true;
  }

  return target.role !== UserRole.SUPERADMIN;
}

export function hasRequiredRole(
  userRole: UserRole,
  requiredRoles: UserRole[],
): boolean {
  if (requiredRoles.includes(userRole)) {
    return true;
  }

  return (
    userRole === UserRole.SUPERADMIN &&
    requiredRoles.includes(UserRole.ADMIN)
  );
}
