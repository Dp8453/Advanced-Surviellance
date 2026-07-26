import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/userRepository';
import { SignupDto, LoginDto, RefreshTokenDto, AuthResponseDto } from '../dtos/auth.dto';
import { AppError } from '../utils/AppError';
import { jwtConfig } from '../config/jwt.config';

export class AuthService {
  private async generateAuthTokens(user: any) {
    const payload = { id: user._id, role: user.role, email: user.email };

    const accessToken = jwt.sign(payload, jwtConfig.secret, { expiresIn: jwtConfig.accessTokenExpiresIn as any });
    const refreshToken = jwt.sign(payload, jwtConfig.refreshSecret, { expiresIn: jwtConfig.refreshTokenExpiresIn as any });

    user.refreshTokens = user.refreshTokens || [];
    user.refreshTokens.push(refreshToken);
    await userRepository.save(user);

    return { accessToken, refreshToken };
  }

  async signup(dto: SignupDto): Promise<AuthResponseDto> {
    const existingUser = await userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new AppError('An operator account with this email already exists.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(dto.password, salt);

    const newUser = await userRepository.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      role: dto.role || 'operator',
      refreshTokens: [],
    });

    const { accessToken, refreshToken } = await this.generateAuthTokens(newUser);

    return {
      token: accessToken,
      accessToken,
      refreshToken,
      user: {
        id: newUser._id.toString(),
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    };
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await userRepository.findByEmail(dto.email);
    if (!user) {
      throw new AppError('Invalid email or password credentials.', 401);
    }

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password credentials.', 401);
    }

    const { accessToken, refreshToken } = await this.generateAuthTokens(user);

    return {
      token: accessToken,
      accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refreshToken(dto: RefreshTokenDto) {
    if (!dto.refreshToken) {
      throw new AppError('Refresh token is required.', 400);
    }

    let decoded: any;
    try {
      decoded = jwt.verify(dto.refreshToken, jwtConfig.refreshSecret);
    } catch (err) {
      throw new AppError('Invalid or expired refresh token.', 401);
    }

    const user = await userRepository.findById(decoded.id);
    if (!user) {
      throw new AppError('User belonging to this token no longer exists.', 401);
    }

    const activeTokens = user.refreshTokens || [];
    const tokenIndex = activeTokens.indexOf(dto.refreshToken);

    if (tokenIndex === -1) {
      user.refreshTokens = [];
      await userRepository.save(user);
      throw new AppError('Security breach detected: Invalid token reuse. All active sessions invalidated.', 403);
    }

    activeTokens.splice(tokenIndex, 1);
    user.refreshTokens = activeTokens;

    const payload = { id: user._id, role: user.role, email: user.email };
    const newAccessToken = jwt.sign(payload, jwtConfig.secret, { expiresIn: jwtConfig.accessTokenExpiresIn as any });
    const newRefreshToken = jwt.sign(payload, jwtConfig.refreshSecret, { expiresIn: jwtConfig.refreshTokenExpiresIn as any });

    user.refreshTokens.push(newRefreshToken);
    await userRepository.save(user);

    return {
      token: newAccessToken,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(dto: RefreshTokenDto) {
    if (dto.refreshToken) {
      try {
        const decoded: any = jwt.decode(dto.refreshToken);
        if (decoded && decoded.id) {
          const user = await userRepository.findById(decoded.id);
          if (user && user.refreshTokens) {
            user.refreshTokens = user.refreshTokens.filter((t: string) => t !== dto.refreshToken);
            await userRepository.save(user);
          }
        }
      } catch (_) {}
    }
    return { message: 'Session logged out successfully.' };
  }

  async getProfile(userId: string) {
    const user = await userRepository.findByIdWithoutPassword(userId);
    if (!user) {
      throw new AppError('Operator profile not found.', 404);
    }
    return user;
  }
}

export const authService = new AuthService();
