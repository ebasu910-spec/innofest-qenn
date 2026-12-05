import crypto from 'node:crypto';
import {Router, type Request, type Response} from 'express';
import multer from 'multer';
import {db} from '../db.ts';
import {
  calculateAge,
  citizenRegisterSchema,
  lawyerRegisterSchema,
  loginSchema,
  sanitizePlainText,
} from '../../shared/validation.ts';
import {buildLawyerBioRu} from '../../shared/lawyerStats.ts';
import {
  clearSessionCookie,
  createRateLimiter,
  generateOtpCode,
  generateRandomToken,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../services/security.ts';
import {notificationService} from '../services/notifications.ts';
import {storageService} from '../services/storage.ts';
import {getPublicUserById} from '../services/queries.ts';
import {requireAuth, type AuthenticatedRequest} from '../middleware/auth.ts';
import type {Language} from '../../shared/types.ts';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: 5 * 1024 * 1024, files: 6},
});

const authLimiter = createRateLimiter({windowMs: 60_000, maxRequests: 25});

function parseSpecializationField(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => sanitizePlainText(String(item))).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr)) {
          return arr.map((item) => sanitizePlainText(String(item))).filter(Boolean);
        }
      } catch {
        // fallback comma split
      }
    }
    return trimmed
      .split(',')
      .map((item) => sanitizePlainText(item))
      .filter(Boolean);
  }
  return [];
}

router.post(
  '/register',
  authLimiter,
  upload.array('documents', 6),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const rawAccountType = String(req.body?.accountType || 'USER');
      const now = new Date().toISOString();
      const smsCode = generateOtpCode();
      const emailToken = generateRandomToken();

      if (rawAccountType === 'USER') {
        const parsed = citizenRegisterSchema.safeParse({
          ...req.body,
          consentAccepted: req.body?.consentAccepted === true || req.body?.consentAccepted === 'true',
        });
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Проверьте корректность данных регистрации',
          });
          return;
        }
        const data = parsed.data;
        const normalizedEmail = data.email.trim().toLowerCase();
        const existing = db
          .prepare('SELECT id FROM users WHERE phone = ? OR email = ?')
          .get(data.phone, normalizedEmail) as {id: string} | undefined;
        if (existing) {
          res.status(409).json({error: 'Пользователь с таким телефоном или email уже существует'});
          return;
        }

        const userId = crypto.randomUUID();
        const passwordHash = await hashPassword(data.password);

        db.prepare(
          `INSERT INTO users (id, role, first_name, last_name, middle_name, birth_date, phone, email, password_hash, phone_verified, email_verified, sms_code, email_token, language, created_at)
           VALUES (?, 'USER', ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`
        ).run(
          userId,
          sanitizePlainText(data.firstName),
          sanitizePlainText(data.lastName),
          sanitizePlainText(data.middleName || ''),
          data.birthDate,
          data.phone,
          normalizedEmail,
          passwordHash,
          smsCode,
          emailToken,
          data.language,
          now
        );

        await notificationService.sendSms(
          data.phone,
          `Код подтверждения «ҚАЛҚАН»: ${smsCode}`,
          userId
        );
        await notificationService.sendEmail(
          normalizedEmail,
          'Подтверждение регистрации — ҚАЛҚАН',
          `Ваш код подтверждения email: ${emailToken}`,
          userId
        );

        const token = signSessionToken({userId, role: 'USER'});
        setSessionCookie(res, token);
        const user = getPublicUserById(userId);
        res.status(201).json({
          token,
          user,
          verificationNotice:
            process.env.NODE_ENV !== 'production'
              ? {smsCode, emailToken}
              : undefined,
        });
        return;
      }

      // Lawyer or Law Company registration
      const specs = parseSpecializationField(req.body?.specialization);
      const parsedLawyer = lawyerRegisterSchema.safeParse({
        ...req.body,
        specialization: specs,
        consentAccepted: req.body?.consentAccepted === true || req.body?.consentAccepted === 'true',
      });
      if (!parsedLawyer.success) {
        res.status(400).json({
          error: parsedLawyer.error.issues[0]?.message || 'Проверьте корректность данных регистрации юриста',
        });
        return;
      }

      const data = parsedLawyer.data;
      const age = calculateAge(data.birthDate);
      if (data.experienceYears > Math.max(0, age - 22)) {
        res.status(400).json({
          error: 'Указанный стаж работы превышает допустимый для вашего возраста',
        });
        return;
      }

      const files = (req.files as Express.Multer.File[] | undefined) || [];
      if (files.length === 0) {
        res.status(400).json({
          error: 'Загрузите подтверждающие документы (удостоверение, диплом, лицензия или документы компании)',
        });
        return;
      }

      if (data.accountType === 'LAW_COMPANY') {
        if (!data.companyName.trim() || !/^\d{12}$/.test(data.companyBin.trim())) {
          res.status(400).json({
            error: 'Для юридической компании укажите название и корректный 12-значный БИН',
          });
          return;
        }
      }

      const normalizedEmail = data.email.trim().toLowerCase();
      const existing = db
        .prepare('SELECT id FROM users WHERE phone = ? OR email = ?')
        .get(data.phone, normalizedEmail) as {id: string} | undefined;
      if (existing) {
        res.status(409).json({error: 'Пользователь с таким телефоном или email уже существует'});
        return;
      }

      if (data.accountType === 'LAW_COMPANY') {
        const existingBin = db
          .prepare('SELECT id FROM companies WHERE bin = ?')
          .get(data.companyBin.trim()) as {id: string} | undefined;
        if (existingBin) {
          res.status(409).json({error: 'Компания с таким БИН уже зарегистрирована'});
          return;
        }
      }

      // Store uploaded verification files safely before inserting DB records
      const storedDocs: Array<{
        type: string;
        fileKey: string;
        originalName: string;
        mimeType: string;
        sizeBytes: number;
      }> = [];

      const docTypes = parseSpecializationField(req.body?.documentTypes);
      for (let i = 0; i < files.length; i++) {
        const meta = await storageService.saveDocument(files[i]);
        storedDocs.push({
          type: docTypes[i] || (i === 0 ? 'IDENTITY_OR_LICENSE' : 'DIPLOMA_OR_COMPANY_DOC'),
          ...meta,
        });
      }

      const userId = crypto.randomUUID();
      const role = data.accountType === 'LAW_COMPANY' ? 'COMPANY_ADMIN' : 'LAWYER';
      const passwordHash = await hashPassword(data.password);

      db.prepare(
        `INSERT INTO users (id, role, first_name, last_name, middle_name, birth_date, phone, email, password_hash, phone_verified, email_verified, sms_code, email_token, language, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`
      ).run(
        userId,
        role,
        sanitizePlainText(data.firstName),
        sanitizePlainText(data.lastName),
        sanitizePlainText(data.middleName || ''),
        data.birthDate,
        data.phone,
        normalizedEmail,
        passwordHash,
        smsCode,
        emailToken,
        data.language,
        now
      );

      const currentYear = new Date().getFullYear();
      const birthYear = new Date(data.birthDate).getUTCFullYear() || 1990;
      const careerStartYear = currentYear - data.experienceYears;
      const licenseIssuedYear = Math.min(currentYear, careerStartYear + 1);
      const bioText =
        sanitizePlainText(data.bio || '') ||
        buildLawyerBioRu({
          experienceYears: data.experienceYears,
          specializations: data.specialization,
          casesClosed: 0,
        });

      let companyId: string | null = null;
      if (data.accountType === 'LAW_COMPANY') {
        companyId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO companies (id, name, bin, city, description, public_phone, status, rating_avg, reviews_count, admin_user_id, is_demo, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 'PENDING', 0, 0, ?, 0, ?)`
        ).run(
          companyId,
          sanitizePlainText(data.companyName),
          data.companyBin.trim(),
          sanitizePlainText(data.city),
          bioText,
          data.phone,
          userId,
          now
        );
      }

      const lawyerId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO lawyer_profiles (
           id, user_id, birth_year, career_start_year, license_issued_year, experience_years,
           specialization_json, city, bio, license_number, company_id, status,
           rating_avg, rating_raw, reviews_count, cases_closed, cases_won, cases_lost, cases_settled, cases_active,
           public_phone, is_demo, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 0, 0, 0, 0, 0, 0, 0, 2, ?, 0, ?)`
      ).run(
        lawyerId,
        userId,
        birthYear,
        careerStartYear,
        licenseIssuedYear,
        data.experienceYears,
        JSON.stringify(data.specialization),
        sanitizePlainText(data.city),
        bioText,
        sanitizePlainText(data.licenseNumber || ''),
        companyId,
        data.phone,
        now
      );

      const insertDocStmt = db.prepare(
        `INSERT INTO verification_documents (id, owner_user_id, type, file_key, original_name, mime_type, size_bytes, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
      );
      for (const doc of storedDocs) {
        insertDocStmt.run(
          crypto.randomUUID(),
          userId,
          doc.type,
          doc.fileKey,
          doc.originalName,
          doc.mimeType,
          doc.sizeBytes,
          now
        );
      }

      await notificationService.sendSms(
        data.phone,
        `Код подтверждения «ҚАЛҚАН»: ${smsCode}. Заявка юриста принята на модерацию.`,
        userId
      );
      await notificationService.sendEmail(
        normalizedEmail,
        'Заявка юриста принята на модерацию — ҚАЛҚАН',
        `Ваш код подтверждения email: ${emailToken}. Документы переданы на проверку администратору.`,
        userId
      );

      const token = signSessionToken({userId, role});
      setSessionCookie(res, token);
      const user = getPublicUserById(userId);
      res.status(201).json({
        token,
        user,
        verificationNotice:
          process.env.NODE_ENV !== 'production'
            ? {smsCode, emailToken}
            : undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка регистрации';
      res.status(400).json({error: msg});
    }
  }
);

router.post('/login', authLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Укажите email/телефон и пароль'});
    return;
  }

  const identifier = parsed.data.identifier.trim();
  const row = db
    .prepare('SELECT id, role, password_hash FROM users WHERE LOWER(email) = LOWER(?) OR phone = ?')
    .get(identifier, identifier) as {id: string; role: string; password_hash: string} | undefined;

  if (!row) {
    res.status(401).json({error: 'Неверный логин или пароль'});
    return;
  }

  const ok = await verifyPassword(parsed.data.password, row.password_hash);
  if (!ok) {
    res.status(401).json({error: 'Неверный логин или пароль'});
    return;
  }

  const token = signSessionToken({userId: row.id, role: row.role as 'USER' | 'LAWYER' | 'COMPANY_ADMIN' | 'ADMIN'});
  setSessionCookie(res, token);
  const user = getPublicUserById(row.id);
  res.json({token, user});
});

router.post('/logout', (_req: Request, res: Response): void => {
  clearSessionCookie(res);
  res.json({ok: true});
});

router.get('/session', (req: AuthenticatedRequest, res: Response): void => {
  res.json({user: req.authUser ?? null});
});

router.post('/verify-phone', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const code = String(req.body?.code || '').trim();
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({error: 'Введите 6-значный SMS-код'});
    return;
  }
  const row = db
    .prepare('SELECT sms_code FROM users WHERE id = ?')
    .get(req.authUser!.id) as {sms_code: string | null} | undefined;

  if (!row || !row.sms_code || row.sms_code !== code) {
    res.status(400).json({error: 'Неверный SMS-код'});
    return;
  }

  db.prepare('UPDATE users SET phone_verified = 1, sms_code = NULL WHERE id = ?').run(req.authUser!.id);
  res.json({user: getPublicUserById(req.authUser!.id)});
});

router.post('/verify-email', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const token = String(req.body?.token || '').trim();
  if (!token) {
    res.status(400).json({error: 'Введите код подтверждения email'});
    return;
  }
  const row = db
    .prepare('SELECT email_token FROM users WHERE id = ?')
    .get(req.authUser!.id) as {email_token: string | null} | undefined;

  if (!row || !row.email_token || row.email_token !== token) {
    res.status(400).json({error: 'Неверный токен подтверждения email'});
    return;
  }

  db.prepare('UPDATE users SET email_verified = 1, email_token = NULL WHERE id = ?').run(req.authUser!.id);
  res.json({user: getPublicUserById(req.authUser!.id)});
});

router.post('/resend-verification', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (req.authUser!.id === 'admin-root') {
    res.status(400).json({error: 'Недоступно для системного администратора'});
    return;
  }
  const smsCode = generateOtpCode();
  const emailToken = generateRandomToken();
  db.prepare('UPDATE users SET sms_code = ?, email_token = ? WHERE id = ?').run(
    smsCode,
    emailToken,
    req.authUser!.id
  );
  await notificationService.sendSms(
    req.authUser!.phone,
    `Новый код подтверждения «ҚАЛҚАН»: ${smsCode}`,
    req.authUser!.id
  );
  await notificationService.sendEmail(
    req.authUser!.email,
    'Подтверждение email — ҚАЛҚАН',
    `Новый код подтверждения email: ${emailToken}`,
    req.authUser!.id
  );
  res.json({
    ok: true,
    verificationNotice:
      process.env.NODE_ENV !== 'production'
        ? {smsCode, emailToken}
        : undefined,
  });
});

router.patch('/language', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const lang = req.body?.language as Language;
  if (lang !== 'ru' && lang !== 'kk') {
    res.status(400).json({error: 'Поддерживаются языки ru и kk'});
    return;
  }
  if (req.authUser!.id !== 'admin-root') {
    db.prepare('UPDATE users SET language = ? WHERE id = ?').run(lang, req.authUser!.id);
  }
  res.json({user: req.authUser!.id === 'admin-root' ? {...req.authUser, language: lang} : getPublicUserById(req.authUser!.id)});
});

router.delete('/account', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  if (req.authUser!.id === 'admin-root') {
    res.status(403).json({error: 'Системная учётная запись не может быть удалена'});
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.authUser!.id);
  clearSessionCookie(res);
  res.json({ok: true});
});

export default router;
