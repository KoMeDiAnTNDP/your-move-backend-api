import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Get, HttpCode, Post, ValidationPipe } from '@nestjs/common';

import { UpdateProfileBodyDto } from '@users/dto/update-profile-body.dto.ts';
import { type User, type UserResponse } from '@users/user.types.ts';
import { UserService } from '@users/users.services.ts';

@Controller('user')
export class UsersController {
  constructor(private readonly usersService: UserService) {}

  private _toUserResponse = (user: User): UserResponse => ({
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    secondName: user.secondName,
    createdAt: user.createdAt,
  });

  @Get('me')
  getCurrUser(@CurrentUser() user: User): UserResponse {
    return this._toUserResponse(user);
  }

  @Post('update')
  @HttpCode(200)
  updateUser(
    @CurrentUser('id') id: string,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    updateProfileDTO: UpdateProfileBodyDto,
  ): UserResponse {
    const user = this.usersService.updateUser(id, updateProfileDTO);

    return this._toUserResponse(user);
  }
}
