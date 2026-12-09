import { IsNotEmpty, IsString } from 'class-validator';

export class AuthRefreshTokenBodyDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
