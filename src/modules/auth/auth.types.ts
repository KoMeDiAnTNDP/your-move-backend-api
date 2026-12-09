import '@nestjs/authentication';

import { User } from '@/modules/users/user.types.ts';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    refreshToken: true;
  }
}
