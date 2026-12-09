import { IsNotEmpty, IsString } from 'class-validator';

export class AuthBodyDto {
  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}
