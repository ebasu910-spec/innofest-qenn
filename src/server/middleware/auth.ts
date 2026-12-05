import type {Request, Response, NextFunction} from 'express';
import type {UserPublic} from '../../shared/types.ts';
import {extractTokenFromRequest, verifySessionToken} from '../services/security.ts';
import {getPublicUserById} from '../services/queries.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: UserPublic | null;
  authTokenPayload?: {userId: string; role: string} | null;
}

export function attachOptionalUser(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractTokenFromRequest(req);
  if (!token) {
    req.authUser = null;
    req.authTokenPayload = null;
    next();
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    req.authUser = null;
    req.authTokenPayload = null;
    next();
    return;
  }
  req.authTokenPayload = {userId: payload.userId, role: payload.role};
  if (payload.userId === 'admin-root') {
    req.authUser = {
      id: 'admin-root',
      role: 'ADMIN',
      firstName: 'Администратор',
      lastName: 'Системы',
      middleName: '',
      birthDate: '1985-01-01',
      age: 40,
      isMinor: false,
      phone: '+77000000000',
      email: 'admin@zakon.kz',
      phoneVerified: true,
      emailVerified: true,
      language: 'ru',
      createdAt: new Date().toISOString(),
    };
  } else {
    req.authUser = getPublicUserById(payload.userId);
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({error: 'Требуется авторизация'});
    return;
  }
  next();
}

export function requireAdultUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({error: 'Требуется авторизация'});
    return;
  }
  if (req.authUser.isMinor) {
    res.status(403).json({
      error: 'Раздел и функции подбора юристов недоступны пользователям младше 18 лет.',
    });
    return;
  }
  next();
}

export function forbidIfMinor(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.authUser && req.authUser.isMinor) {
    res.status(403).json({
      error: 'Доступ к каталогу юристов ограничен для пользователей младше 18 лет.',
    });
    return;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'ADMIN') {
    res.status(403).json({error: 'Требуются права администратора модерации'});
    return;
  }
  next();
}
