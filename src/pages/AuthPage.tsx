import {useState} from 'react';
import {UserCheck, Scale, Upload, CheckCircle2, ArrowLeft} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import type {LawyerRegistrationType, UserPublic} from '../shared/types.ts';
import type {AppRoute} from '../components/Header.tsx';

interface AuthPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function AuthPage({onNavigate}: AuthPageProps) {
  const {language, t} = useI18n();
  const isKk = language === 'kk';
  const {user, setSession, refreshSession} = useAuth();

  const [tab, setTab] = useState<'LOGIN' | 'REGISTER'>('REGISTER');
  const [regType, setRegType] = useState<'CHOICE' | 'USER' | 'LAWYER'>('CHOICE');

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Shared register fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [birthDate, setBirthDate] = useState('1995-01-01');
  const [phone, setPhone] = useState('+7');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Lawyer / Company fields
  const [lawyerSubType, setLawyerSubType] = useState<LawyerRegistrationType>('PRIVATE_LAWYER');
  const [experienceYears, setExperienceYears] = useState(3);
  const [city, setCity] = useState('Астана');
  const [specialization, setSpecialization] = useState('Гражданское право, Трудовое право');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [bio, setBio] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyBin, setCompanyBin] = useState('');
  const [companyLawyersCount, setCompanyLawyersCount] = useState(5);
  const [files, setFiles] = useState<File[]>([]);

  // Verification step
  const [verifyStep, setVerifyStep] = useState(false);
  const [smsCodeInput, setSmsCodeInput] = useState('');
  const [emailTokenInput, setEmailTokenInput] = useState('');
  const [devNotice, setDevNotice] = useState<{smsCode?: string; emailToken?: string} | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{token: string; user: UserPublic}>('/api/auth/login', {
        method: 'POST',
        body: {identifier: loginIdentifier, password: loginPassword},
      });
      setSession(res.user, res.token);
      onNavigate('/profile');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCitizenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        token: string;
        user: UserPublic;
        verificationNotice?: {smsCode: string; emailToken: string};
      }>('/api/auth/register', {
        method: 'POST',
        body: {
          accountType: 'USER',
          firstName,
          lastName,
          middleName,
          birthDate,
          phone,
          email,
          password,
          consentAccepted,
          language,
        },
      });
      setSession(res.user, res.token);
      try {
        localStorage.setItem('zakon_onboarding_pending', '1');
      } catch {
        // ignore
      }
      if (res.verificationNotice) {
        setDevNotice(res.verificationNotice);
      }
      setVerifyStep(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка регистрации');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLawyerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (files.length === 0) {
      setErrorMsg(t.auth.documentsUploadHint);
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('accountType', lawyerSubType);
      formData.append('firstName', firstName);
      formData.append('lastName', lastName);
      formData.append('middleName', middleName);
      formData.append('birthDate', birthDate);
      formData.append('phone', phone);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('experienceYears', String(experienceYears));
      formData.append('city', city);
      formData.append('specialization', specialization);
      formData.append('licenseNumber', licenseNumber);
      formData.append('bio', bio);
      formData.append('companyName', companyName);
      formData.append('companyBin', companyBin);
      formData.append('companyLawyersCount', String(companyLawyersCount));
      formData.append('consentAccepted', String(consentAccepted));
      formData.append('language', language);
      for (const f of files) {
        formData.append('documents', f);
      }

      const res = await apiFetch<{
        token: string;
        user: UserPublic;
        verificationNotice?: {smsCode: string; emailToken: string};
      }>('/api/auth/register', {
        method: 'POST',
        body: formData,
        isMultipart: true,
      });
      setSession(res.user, res.token);
      try {
        localStorage.setItem('zakon_onboarding_pending', '1');
      } catch {
        // ignore
      }
      if (res.verificationNotice) {
        setDevNotice(res.verificationNotice);
      }
      setVerifyStep(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка регистрации юриста');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await apiFetch<{user: UserPublic}>('/api/auth/verify-phone', {
        method: 'POST',
        body: {code: smsCodeInput},
      });
      setSession(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка подтверждения SMS');
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await apiFetch<{user: UserPublic}>('/api/auth/verify-email', {
        method: 'POST',
        body: {token: emailTokenInput},
      });
      setSession(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка подтверждения email');
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    try {
      const res = await apiFetch<{verificationNotice?: {smsCode: string; emailToken: string}}>(
        '/api/auth/resend-verification',
        {method: 'POST'}
      );
      if (res.verificationNotice) setDevNotice(res.verificationNotice);
      await refreshSession();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось отправить коды');
    }
  };

  if (verifyStep && user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-5">
          <h1 className="text-2xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">{t.auth.verifyTitle}</h1>

          {devNotice && (
            <div className="bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#1D4ED8]/25 rounded-xl p-3 text-xs tabular-nums text-[#14213D] dark:text-[#F3F4F6] space-y-1">
              <div>SMS OTP: <strong>{devNotice.smsCode}</strong></div>
              <div>Email Token: <strong>{devNotice.emailToken}</strong></div>
            </div>
          )}

          {errorMsg && (
            <p className="text-sm font-semibold text-red-700 dark:text-red-300 bg-[#FEF2F2] dark:bg-red-950/30 border border-red-200 dark:border-red-800/40 rounded-lg p-3">
              {errorMsg}
            </p>
          )}

          <form onSubmit={(e) => void handleVerifyPhone(e)} className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.smsCodeLabel}</label>
              {user.phoneVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  {t.auth.verifiedBadge}
                </span>
              )}
            </div>
            {!user.phoneVerified && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={smsCodeInput}
                  onChange={(e) => setSmsCodeInput(e.target.value)}
                  maxLength={6}
                  placeholder="123456"
                  className="flex-1 px-3 py-2 border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl tabular-nums"
                />
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-sm font-semibold cursor-pointer"
                >
                  {t.auth.verifyPhoneBtn}
                </button>
              </div>
            )}
          </form>

          <form onSubmit={(e) => void handleVerifyEmail(e)} className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.emailTokenLabel}</label>
              {user.emailVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  {t.auth.verifiedBadge}
                </span>
              )}
            </div>
            {!user.emailVerified && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={emailTokenInput}
                  onChange={(e) => setEmailTokenInput(e.target.value)}
                  placeholder="token..."
                  className="flex-1 px-3 py-2 border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl tabular-nums text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-sm font-semibold cursor-pointer"
                >
                  {t.auth.verifyEmailBtn}
                </button>
              </div>
            )}
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#14213D]/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => void handleResend()}
              className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer min-h-[44px]"
            >
              {t.auth.resendBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event('zakon:onboarding'));
                onNavigate('/profile');
              }}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
            >
              {t.auth.continueToProfile}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-24 md:pb-12">
      {/* Top Tabs */}
      <div className="inline-flex rounded-xl border border-[#14213D]/12 dark:border-white/12 bg-white dark:bg-[#161F30] p-1 mb-6">
        <button
          type="button"
          onClick={() => {
            setTab('REGISTER');
            setErrorMsg(null);
          }}
          className={`px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer min-h-[44px] ${
            tab === 'REGISTER' ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]' : 'text-[#14213D] dark:text-[#F3F4F6]'
          }`}
        >
          {t.auth.tabRegister}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('LOGIN');
            setErrorMsg(null);
          }}
          className={`px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer min-h-[44px] ${
            tab === 'LOGIN' ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]' : 'text-[#14213D] dark:text-[#F3F4F6]'
          }`}
        >
          {t.auth.tabLogin}
        </button>
      </div>

      {errorMsg && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-800/40 bg-[#FEF2F2] dark:bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {tab === 'LOGIN' ? (
        <form onSubmit={(e) => void handleLogin(e)} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4 max-w-lg">
          <h1 className="text-2xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">{t.auth.loginTitle}</h1>
          <label className="block">
            <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.identifierLabel}</span>
            <input
              type="text"
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              required
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.passwordLabel}</span>
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer min-h-[46px]"
          >
            {t.auth.submitLogin}
          </button>
        </form>
      ) : regType === 'CHOICE' ? (
        <div className="space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">
            {t.auth.chooseTypeTitle}
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setRegType('USER')}
              className="text-left bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 hover:border-[#1D4ED8] rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3 transition-colors cursor-pointer"
            >
              <UserCheck className="w-7 h-7 text-[#1D4ED8] dark:text-[#93C5FD]" strokeWidth={1.5} />
              <h2 className="text-xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">{t.auth.citizenCardTitle}</h2>
              <p className="text-sm text-[#1D4ED8] dark:text-[#93C5FD] leading-relaxed">{t.auth.citizenCardDesc}</p>
            </button>

            <button
              type="button"
              onClick={() => setRegType('LAWYER')}
              className="text-left bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 border-t-[3px] border-t-[#B8860B] hover:border-[#B8860B] rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3 transition-colors cursor-pointer"
            >
              <Scale className="w-7 h-7 text-[#B8860B]" strokeWidth={1.5} />
              <h2 className="text-xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">{t.auth.lawyerCardTitle}</h2>
              <p className="text-sm text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-relaxed">{t.auth.lawyerCardDesc}</p>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-5">
          <button
            type="button"
            onClick={() => setRegType('CHOICE')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>{t.auth.backToChoice}</span>
          </button>

          <h1 className="text-2xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">
            {regType === 'USER' ? t.auth.citizenCardTitle : t.auth.lawyerCardTitle}
          </h1>

          <form
            onSubmit={(e) =>
              void (regType === 'USER' ? handleCitizenRegister(e) : handleLawyerRegister(e))
            }
            className="space-y-4"
          >
            {regType === 'LAWYER' && (
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.lawyerSubTypeLabel}</span>
                <select
                  value={lawyerSubType}
                  onChange={(e) => setLawyerSubType(e.target.value as LawyerRegistrationType)}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                >
                  <option value="PRIVATE_LAWYER">{t.auth.privateLawyer}</option>
                  <option value="COMPANY_EMPLOYEE">{t.auth.companyEmployee}</option>
                  <option value="LAW_COMPANY">{t.auth.lawCompany}</option>
                </select>
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.lastName}</span>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.firstName}</span>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.middleName}</span>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.birthDate}</span>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.phone}</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+77011234567"
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.email}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.password}</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
              />
            </label>

            {regType === 'LAWYER' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.city}</span>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.experienceYears}</span>
                    <input
                      type="number"
                      min={0}
                      max={70}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      required
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.licenseNumber}</span>
                    <input
                      type="text"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                    />
                  </label>
                </div>

                {lawyerSubType === 'LAW_COMPANY' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl border border-[#14213D]/12 dark:border-white/12">
                    <label className="block sm:col-span-2">
                      <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.companyName}</span>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.companyBin}</span>
                      <input
                        type="text"
                        value={companyBin}
                        onChange={(e) => setCompanyBin(e.target.value)}
                        maxLength={12}
                        required
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.companyLawyersCount}</span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={companyLawyersCount}
                        onChange={(e) => setCompanyLawyersCount(Number(e.target.value))}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] tabular-nums"
                      />
                    </label>
                  </div>
                )}

                <label className="block">
                  <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.specialization}</span>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">{t.auth.bio}</span>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                  />
                </label>

                <div className="p-4 rounded-xl border border-dashed border-[#B8860B]/60 bg-[#F7F8FA] dark:bg-[#0F1623] space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6]">
                    <Upload className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
                    <span>{t.auth.documentsUploadLabel}</span>
                  </div>
                  <p className="text-xs text-[#14213D]/70 dark:text-[#F3F4F6]/70">{t.auth.documentsUploadHint}</p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setFiles(Array.from(e.target.files || []))}
                    className="block w-full text-xs text-[#14213D] dark:text-[#F3F4F6] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#14213D] dark:file:bg-[#F5B301] file:text-white dark:file:text-[#14213D] file:font-semibold cursor-pointer"
                  />
                  {files.length > 0 && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {isKk ? `Таңдалған файлдар: ${files.length}` : `Выбрано файлов: ${files.length}`} ({files.map((f) => f.name).join(', ')})
                    </p>
                  )}
                </div>
              </>
            )}

            <label className="flex items-start gap-2.5 text-sm text-[#14213D] dark:text-[#F3F4F6]">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                required
                className="mt-1 w-4 h-4 accent-[#14213D]"
              />
              <span>{t.auth.consentLabel}</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer min-h-[46px]"
            >
              {t.auth.submitRegister}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
