// update-profile-body.dto.ts
import { IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class UpdateProfileBodyDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  firstName?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  secondName?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  username?: string;
}
