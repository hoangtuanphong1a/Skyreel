import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CreateManyUsersDto } from './dto/create-many-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserRole, UserStatus, AuditAction } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  ActorContext,
  canActorAssignRole,
  canActorManageTarget,
  canActorViewTarget,
} from '../../common/utils/user-role.util';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private userSelect = {
    id: true,
    fullName: true,
    email: true,
    phone: true,
    username: true,
    role: true,
    status: true,
    createdAt: true,
    updatedAt: true,
    lastLoginAt: true,
    planCode: true,
    planExpiresAt: true,
    tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
  };

  async create(createUserDto: CreateUserDto, actor?: ActorContext) {
    const existedUsername = await this.prisma.user.findFirst({
      where: {
        username: { equals: createUserDto.username, mode: 'insensitive' },
      },
    });

    if (existedUsername) {
      throw new BadRequestException('Username đã tồn tại');
    }

    if (createUserDto.email) {
      const existedEmail = await this.prisma.user.findUnique({
        where: { email: createUserDto.email },
      });

      if (existedEmail) {
        throw new BadRequestException('Email đã tồn tại');
      }
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        fullName: createUserDto.fullName,
        email: createUserDto.email,
        phone: createUserDto.phone,
        username: createUserDto.username,
        passwordHash,
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
      },
      select: this.userSelect,
    });

    await this.auditLogsService.log({
      userId: actor?.id,
      username: actor?.username,
      action: AuditAction.CREATE,
      entityType: 'User',
      entityId: user.id,
      summary: `Tạo user: ${user.username}`,
    });

    return {
      message: 'Tạo user thành công',
      data: user,
    };
  }

  async createMany(createManyUsersDto: CreateManyUsersDto) {
    const users = createManyUsersDto.users;

    const usernames = users.map((user) => user.username);
    const duplicateUsernames = usernames.filter(
      (username, index) => usernames.indexOf(username) !== index,
    );

    if (duplicateUsernames.length > 0) {
      throw new BadRequestException(
        `Username bị trùng trong danh sách: ${[...new Set(duplicateUsernames)].join(', ')}`,
      );
    }

    const emails = users
      .map((user) => user.email)
      .filter((email): email is string => Boolean(email));

    const duplicateEmails = emails.filter(
      (email, index) => emails.indexOf(email) !== index,
    );

    if (duplicateEmails.length > 0) {
      throw new BadRequestException(
        `Email bị trùng trong danh sách: ${[...new Set(duplicateEmails)].join(', ')}`,
      );
    }

    const existedUsers = await this.prisma.user.findMany({
      where: {
        OR: [
          {
            username: {
              in: usernames,
            },
          },
          {
            email: {
              in: emails.length > 0 ? emails : ['__EMPTY__'],
            },
          },
        ],
      },
      select: {
        username: true,
        email: true,
      },
    });

    if (existedUsers.length > 0) {
      throw new BadRequestException({
        message: 'Một số username hoặc email đã tồn tại',
        existedUsers,
      });
    }

    const createdUsers = await this.prisma.$transaction(
      users.map((user) => {
        const passwordHash = bcrypt.hashSync(user.password, 10);

        return this.prisma.user.create({
          data: {
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            username: user.username,
            passwordHash,
            role: UserRole.USER,
            status: UserStatus.ACTIVE,
          },
          select: this.userSelect,
        });
      }),
    );

    return {
      message: `Tạo ${createdUsers.length} user thành công`,
      data: createdUsers,
      meta: {
        total: createdUsers.length,
      },
    };
  }

  async findAll(
    query: {
      page?: number;
      limit?: number;
      search?: string;
      role?: UserRole;
      status?: UserStatus;
    },
    actor?: ActorContext,
  ) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const hideSuperAdmin = actor?.role !== UserRole.SUPERADMIN;

    const where = {
      AND: [
        query.search
          ? {
              OR: [
                {
                  username: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  fullName: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  email: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  phone: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            }
          : {},
        hideSuperAdmin ? { role: { not: UserRole.SUPERADMIN } } : {},
        query.role ? { role: query.role } : {},
        query.status ? { status: query.status } : {},
      ],
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        select: this.userSelect,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      message: 'Lấy danh sách user thành công',
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async getUserById(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: this.userSelect,
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy user');
    }

    return user;
  }

  async findOne(id: number, actor?: ActorContext) {
    const user = await this.getUserById(id);

    if (!canActorViewTarget(actor, user)) {
      throw new NotFoundException('Không tìm thấy user');
    }

    return {
      message: 'Lấy thông tin user thành công',
      data: user,
    };
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto,
    actor?: ActorContext,
  ) {
    const existing = await this.getUserById(id);

    if (updateUserDto.role !== undefined) {
      if (!actor) {
        throw new BadRequestException('Không có quyền thay đổi vai trò');
      }

      if (updateUserDto.role === UserRole.SUPERADMIN) {
        throw new BadRequestException(
          'Không thể gán vai trò Super Admin qua hệ thống',
        );
      }

      if (
        !canActorAssignRole(actor, existing, updateUserDto.role)
      ) {
        throw new BadRequestException(
          'Bạn không có quyền thay đổi vai trò tài khoản này',
        );
      }
    } else if (
      actor &&
      actor.id !== id &&
      !canActorManageTarget(actor, existing)
    ) {
      throw new BadRequestException(
        'Bạn không có quyền cập nhật tài khoản này',
      );
    }

    if (updateUserDto.username) {
      const existedUsername = await this.prisma.user.findFirst({
        where: {
          username: { equals: updateUserDto.username, mode: 'insensitive' },
          NOT: { id },
        },
      });

      if (existedUsername) {
        throw new BadRequestException('Username đã tồn tại');
      }
    }

    if (updateUserDto.email) {
      const existedEmail = await this.prisma.user.findFirst({
        where: {
          email: updateUserDto.email,
          NOT: { id },
        },
      });

      if (existedEmail) {
        throw new BadRequestException('Email đã tồn tại');
      }
    }

    const { password, ...fields } = updateUserDto;

    if (password !== undefined && actor?.id === id) {
      throw new BadRequestException(
        'Đổi mật khẩu của chính mình ở mục Tài khoản (cần mật khẩu cũ)',
      );
    }

    // Admin đặt lại mật khẩu → thu hồi mọi phiên của tài khoản đó.
    const user = await this.prisma.$transaction(async (tx) => {
      if (password !== undefined) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return tx.user.update({
        where: { id },
        data: {
          ...fields,
          ...(password !== undefined
            ? {
                passwordHash: await bcrypt.hash(password, 10),
                tokenVersion: { increment: 1 },
              }
            : {}),
        },
        select: this.userSelect,
      });
    });

    await this.auditLogsService.log({
      userId: actor?.id,
      username: actor?.username,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: user.id,
      summary:
        password !== undefined
          ? `Đặt lại mật khẩu: ${user.username}`
          : `Cập nhật user: ${user.username}`,
    });

    return {
      message: 'Cập nhật user thành công',
      data: user,
    };
  }

  async updateStatus(
    id: number,
    updateUserStatusDto: UpdateUserStatusDto,
    actor?: ActorContext,
  ) {
    const existing = await this.getUserById(id);

    if (!canActorManageTarget(actor, existing)) {
      throw new BadRequestException(
        'Bạn không có quyền cập nhật trạng thái tài khoản này',
      );
    }

    const nextStatus = updateUserStatusDto.status;
    const shouldRevokeSessions =
      nextStatus !== UserStatus.ACTIVE && existing.status !== nextStatus;

    const [user] = await this.prisma.$transaction(async (tx) => {
      if (shouldRevokeSessions) {
        await tx.refreshToken.updateMany({
          where: {
            userId: id,
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
          },
        });
      }

      const updatedUser = await tx.user.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(shouldRevokeSessions
            ? {
                tokenVersion: {
                  increment: 1,
                },
              }
            : {}),
        },
        select: this.userSelect,
      });

      return [updatedUser];
    });

    await this.auditLogsService.log({
      userId: actor?.id,
      username: actor?.username,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: user.id,
      summary: `Cập nhật trạng thái user: ${user.username} -> ${nextStatus}`,
    });

    return {
      message: 'Cập nhật trạng thái user thành công',
      data: user,
    };
  }

  async remove(id: number, actor?: ActorContext) {
    const existing = await this.getUserById(id);

    if (!canActorManageTarget(actor, existing)) {
      throw new BadRequestException('Bạn không có quyền xóa tài khoản này');
    }

    await this.prisma.user.delete({
      where: { id },
    });

    await this.auditLogsService.log({
      userId: actor?.id,
      username: actor?.username,
      action: AuditAction.DELETE,
      entityType: 'User',
      entityId: id,
      summary: `Xóa user: ${existing.username}`,
    });

    return {
      message: 'Xóa user thành công',
      data: null,
    };
  }
}
