import { Public, TokenService } from '@nestjs/authentication';
import { Body, Controller, HttpCode, Post, ValidationPipe } from '@nestjs/common';

import { AuthBodyDto } from '@auth/dto/auth-body.dto.ts';
import { AuthRefreshTokenBodyDto } from '@auth/dto/auth-refresh-token.dto.ts';
import { AuthCredentialsService } from '@auth/services/auth.credentials-service.ts';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authCredentials: AuthCredentialsService,
    private readonly tokenService: TokenService,
  ) {}

  @Post('sign-up')
  async signUp(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    { username, password }: AuthBodyDto,
  ) {
    const user = await this.authCredentials.registry(username, password);

    return this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    { username, password }: AuthBodyDto,
  ) {
    const user = await this.authCredentials.login(username, password);

    return this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
  }

  @Post('token/refresh')
  @HttpCode(200)
  async refresh(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    { refreshToken }: AuthRefreshTokenBodyDto,
  ) {
    return this.tokenService.refresh(refreshToken);
  }

  @Post('token/revoke')
  @HttpCode(204)
  async revoke(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    { refreshToken }: AuthRefreshTokenBodyDto,
  ) {
    await this.tokenService.revoke(refreshToken);
  }
}
