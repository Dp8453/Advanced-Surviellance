import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt.config';
import { AuthenticatedRequest, JwtPayload } from '../interfaces/express.interface';

export { AuthenticatedRequest, JwtPayload };

/**
 * Protects route, requires valid JWT in Authorization header.
 */
export function protect(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401).json({ message: 'Access denied. Security token missing.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Access denied. Invalid security token.' });
  }
}

/**
 * Restricts access to specific roles.
 */
export function authorize(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized. Login required.' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: `Access forbidden. Role '${req.user.role}' lacks permissions.` });
      return;
    }

    next();
  };
}
