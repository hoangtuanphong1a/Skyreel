import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuditAction } from '@prisma/client';
import { Request } from 'express';

type JwtPayload = {
  sub: number;
  username: string;
  role: string;
  tokenVersion: number;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private getRefreshExpireDate() {
    const expiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const now = new Date();

    if (expiresIn.endsWith('d')) {
      now.setDate(now.getDate() + Number(expiresIn.replace('d', '')));
      return now;
    }

    if (expiresIn.endsWith('h')) {
      now.setHours(now.getHours() + Number(expiresIn.replace('h', '')));
      return now;
    }

    if (expiresIn.endsWith('m')) {
      now.setMinutes(now.getMinutes() + Number(expiresIn.replace('m', '')));
      return now;
    }

    now.setDate(now.getDate() + 7);
    return now;
  }

  private async signTokens(payload: JwtPayload) {
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get<string>(
        'JWT_ACCESS_EXPIRES_IN',
        '1h',
      ) as any,
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>(
        'JWT_REFRESH_EXPIRES_IN',
        '7d',
      ) as any,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  private async saveRefreshToken(userId: number, refreshToken: string) {
    const tokenHash = await bcrypt.hash(refreshToken, 10);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: this.getRefreshExpireDate(),
      },
    });
  }

  private async revokeRefreshToken(userId: number, refreshToken: string) {
    // Cho phép dùng lại token vừa xoay trong 60 giây: hai tab (hoặc hai lần tải trang)
    // cùng gửi một cookie thì lần sau không bị đăng xuất oan.
    const graceFrom = new Date(Date.now() - 60_000);
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        OR: [{ revokedAt: null }, { revokedAt: { gt: graceFrom } }],
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    for (const token of tokens) {
      const matched = await bcrypt.compare(refreshToken, token.tokenHash);

      if (matched) {
        if (token.revokedAt) return true;
        await this.prisma.refreshToken.update({
          where: {
            id: token.id,
          },
          data: {
            revokedAt: new Date(),
          },
        });

        return true;
      }
    }

    return false;
  }

  async login(dto: LoginDto, req?: Request) {
    // Khớp đúng chữ trước; không có thì bỏ qua hoa/thường (tài khoản cũ có
    // thể chứa chữ hoa, còn điện thoại hay tự viết hoa chữ đầu khi gõ).
    const user =
      (await this.prisma.user.findUnique({
        where: { username: dto.username },
      })) ??
      (await this.prisma.user.findFirst({
        where: { username: { equals: dto.username, mode: 'insensitive' } },
        orderBy: { id: 'asc' },
      }));

    if (!user) {
      await this.auditLogsService.log({
        username: dto.username,
        action: AuditAction.LOGIN_FAILED,
        entityType: 'User',
        summary: `Đăng nhập thất bại: ${dto.username}`,
        req,
      });
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không đúng');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      await this.auditLogsService.log({
        userId: user.id,
        username: user.username,
        action: AuditAction.LOGIN_FAILED,
        entityType: 'User',
        entityId: user.id,
        summary: `Đăng nhập thất bại: ${user.username}`,
        req,
      });
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không đúng');
    }

    if (user.status === 'BANNED') {
      throw new ForbiddenException('Tài khoản đã bị cấm');
    }

    if (user.status === 'INACTIVE') {
      throw new ForbiddenException('Tài khoản chưa được kích hoạt');
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException('Tài khoản không hoạt động');
    }

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    const tokens = await this.signTokens(payload);

    await this.saveRefreshToken(user.id, tokens.refreshToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditLogsService.log({
      userId: user.id,
      username: user.username,
      action: AuditAction.LOGIN,
      entityType: 'User',
      entityId: user.id,
      summary: `Đăng nhập: ${user.username}`,
      req,
    });

    return {
      message: 'Đăng nhập thành công',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user.id,
          fullName: user.fullName,
          username: user.username,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          planCode: user.planCode,
          planExpiresAt: user.planExpiresAt,
        },
      },
    };
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Tài khoản không hoạt động');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Token đã bị thu hồi');
    }

    const revoked = await this.revokeRefreshToken(user.id, refreshToken);

    if (!revoked) {
      throw new UnauthorizedException('Refresh token đã bị thu hồi');
    }

    const newPayload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    const newTokens = await this.signTokens(newPayload);

    await this.saveRefreshToken(user.id, newTokens.refreshToken);

    return {
      message: 'Làm mới token thành công',
      data: {
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken,
      },
    };
  }

  async logout(refreshToken: string) {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      return {
        message: 'Đăng xuất thành công',
        data: null,
      };
    }

    await this.revokeRefreshToken(payload.sub, refreshToken);

    await this.prisma.user.update({
      where: {
        id: payload.sub,
      },
      data: {
        tokenVersion: {
          increment: 1,
        },
      },
    });

    return {
      message: 'Đăng xuất thành công',
      data: null,
    };
  }

  async logoutAll(userId: number) {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        tokenVersion: {
          increment: 1,
        },
      },
    });

    return {
      message: 'Đăng xuất khỏi tất cả thiết bị thành công',
      data: null,
    };
  }

  async me(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        tokenVersion: true,
        planCode: true,
        planExpiresAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    return {
      message: 'Lấy thông tin người dùng thành công',
      data: user,
    };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existing) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    if (dto.email) {
      const emailTaken = await this.prisma.user.findFirst({
        where: {
          email: dto.email,
          NOT: { id: userId },
        },
      });

      if (emailTaken) {
        throw new BadRequestException('Email đã được sử dụng');
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: dto.fullName,
        email: dto.email,
        phone: dto.phone,
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        tokenVersion: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await this.auditLogsService.log({
      userId: user.id,
      username: user.username,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: user.id,
      summary: `Cập nhật hồ sơ: ${user.username}`,
    });

    return {
      message: 'Cập nhật hồ sơ thành công',
      data: user,
    };
  }

  // Đổi mật khẩu: kiểm mật khẩu cũ, thu hồi mọi phiên khác (tokenVersion + 1).
  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!ok) {
      throw new BadRequestException('Mật khẩu hiện tại không đúng');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      }),
    ]);

    await this.auditLogsService.log({
      userId: user.id,
      username: user.username,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: user.id,
      summary: `Đổi mật khẩu: ${user.username}`,
    });

    return {
      message: 'Đổi mật khẩu thành công, vui lòng đăng nhập lại',
      data: null,
    };
  }
}
