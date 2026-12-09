export type UserDTO = {
  username: string;
  firstName?: string;
  secondName?: string;
  passwordHash: string;
};

export type User = {
  id: string;
  createdAt: string;
} & UserDTO;

export type UpdateUserDTO = Partial<Omit<UserDTO, 'passwordHash'>>;

export type UserResponse = Omit<User, 'passwordHash'>;
