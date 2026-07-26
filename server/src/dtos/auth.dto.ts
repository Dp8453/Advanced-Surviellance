export interface SignupDto {
  name: string;
  email: string;
  password: string;
  role?: 'admin' | 'operator';
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponseDto {
  token: string;
  accessToken: string;
  refreshToken: string;
  user: UserResponseDto;
}
