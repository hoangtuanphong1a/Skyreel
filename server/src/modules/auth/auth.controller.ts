import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';

import { AuthService } from './auth.service';
import {
  clearRefreshTokenCookie,
  getRefreshCookieMaxAgeMs,
  getRefreshTokenFromRequest,
  setRefreshTokenCookie,
} from './auth-cookie.util';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

type AuthRequest = Request & {
  user: {
    id: number;
    username: string;
    role: string;
  };
};

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getRefreshCookieMaxAge() {
    return getRefreshCookieMaxAgeMs(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    );
  }

  @Post('login')
  @ApiOperation({
    summary: 'Đăng nhập',
  })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, req);

    setRefreshTokenCookie(
      res,
      result.data.refreshToken,
      this.getRefreshCookieMaxAge(),
    );

    return {
      message: result.message,
      data: {
        accessToken: result.data.accessToken,
        user: result.data.user,
      },
    };
  }

  @Post('refresh')
  @ApiOperation({
    summary: 'Làm mới access token bằng refresh token (httpOnly cookie)',
  })
  async refresh(
    @Req() req: Request,
    @Body() dto: RefreshTokenDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = getRefreshTokenFromRequest(req.cookies, dto.refreshToken);

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const result = await this.authService.refresh(refreshToken);

    setRefreshTokenCookie(
      res,
      result.data.refreshToken,
      this.getRefreshCookieMaxAge(),
    );

    return {
      message: result.message,
      data: {
        accessToken: result.data.accessToken,
      },
    };
  }

  @Post('logout')
  @ApiOperation({
    summary: 'Đăng xuất và thu hồi refresh token',
  })
  async logout(
    @Req() req: Request,
    @Body() dto: RefreshTokenDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = getRefreshTokenFromRequest(req.cookies, dto.refreshToken);
    clearRefreshTokenCookie(res);

    if (!refreshToken) {
      return {
        message: 'Đăng xuất thành công',
        data: null,
      };
    }

    return this.authService.logout(refreshToken);
  }

  @Post('logout-all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Đăng xuất khỏi tất cả thiết bị',
  })
  logoutAll(
    @Req() req: AuthRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    clearRefreshTokenCookie(res);
    return this.authService.logoutAll(req.user.id);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Lấy thông tin người dùng hiện tại',
  })
  me(@Req() req: AuthRequest) {
    return this.authService.me(req.user.id);
  }

  @Patch('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Cập nhật hồ sơ người dùng hiện tại',
  })
  updateMe(@Req() req: AuthRequest, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.id, dto);
  }

  @Patch('me/password')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Đổi mật khẩu (đăng xuất mọi thiết bị)' })
  async changePassword(
    @Req() req: AuthRequest,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.changePassword(req.user.id, dto);
    clearRefreshTokenCookie(res);
    return result;
  }
}
