import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { METHODOLOGY_90_DAYS } from '../data/lumaStatic.ts';
import { api, setAuthToken } from '../lib/api.ts';
import type { Lead, UserPublic } from '../types.ts';
import { AdminDashboard } from './AdminDashboard.tsx';

interface PortalViewProps {
  currentUser: UserPublic | null;
  onAuthChange: (user: UserPublic | null) => void;
  onPublicContentChanged: () => void;
  onGoToContact: () => void;
}

export function PortalView({
  currentUser,
  onAuthChange,
  onPublicContentChanged,
  onGoToContact,
}: PortalViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'setup'>('login');
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [myLeads, setMyLeads] = useState<Lead[]>([]);

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => {
        setNeedsInitialSetup(res.needsInitialSetup);
      })
      .catch(() => undefined);
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && currentUser.role === 'client') {
      api
        .getMe()
        .then((res) => setMyLeads(res.myLeads))
        .catch(() => undefined);
    }
  }, [currentUser]);

  const handleLogout = () => {
    setAuthToken(null);
    onAuthChange(null);
    setMyLeads([]);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      setAuthToken(res.token);
      onAuthChange(res.user);
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await api.register({ name, email, company, password });
      setAuthToken(res.token);
      onAuthChange(res.user);
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrapAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await api.bootstrapAdmin({ name, email, password });
      setAuthToken(res.token);
      setNeedsInitialSetup(false);
      onAuthChange(res.user);
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error configurando administrador.');
    } finally {
      setLoading(false);
    }
  };

  if (currentUser?.role === 'admin') {
    return (
      <AdminDashboard
        currentUser={currentUser}
        onLogout={handleLogout}
        onPublicContentChanged={onPublicContentChanged}
      />
    );
  }

  if (currentUser?.role === 'client') {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#17545E] px-6 py-6 text-white">
          <div>
            <p className="text-xs font-medium text-white/75">Portal de Cliente · Luma Marketing</p>
            <h1 className="mt-1 text-2xl font-bold text-white">Hola, {currentUser.name}</h1>
            <p className="text-sm text-white/80">
              {currentUser.company} · {currentUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-7">
            <h2 className="text-lg font-bold text-[#17545E]">Tus solicitudes registradas</h2>
            {myLeads.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#F3EFE7] p-6">
                <p className="text-sm text-[#2B2B2B]/80">
                  Aún no has enviado solicitudes con el correo {currentUser.email}.
                </p>
                <button
                  type="button"
                  onClick={onGoToContact}
                  className="mt-3 cursor-pointer rounded-lg bg-[#E0812F] px-4 py-2 text-xs font-semibold text-white"
                >
                  Enviar primera solicitud
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {myLeads.map((lead) => (
                  <div key={lead.id} className="rounded-xl bg-[#F3EFE7] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#17545E]">
                        {lead.serviceInterest} ({lead.planType})
                      </span>
                      <span className="text-xs font-semibold text-[#E0812F] uppercase">
                        Estado: {lead.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#2B2B2B]/85">{lead.message}</p>
                    <p className="mt-2 text-xs text-[#2B2B2B]/60 tabular-nums">
                      Enviado: {lead.createdAt.slice(0, 10)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-[#17545E]">Tu plan de primeros 90 días</h2>
            <p className="mt-1 text-xs text-[#2B2B2B]/70">
              Acompañamiento fijo con respuesta en máximo 1 día hábil.
            </p>
            <div className="mt-4 space-y-3">
              {METHODOLOGY_90_DAYS.map((step) => (
                <div key={step.day} className="flex items-start gap-2.5 border-b border-[#2B2B2B]/10 pb-3 last:border-b-0">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E0812F]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-[#17545E]">
                      {step.day} — {step.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#2B2B2B]/80">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-14">
      <div className="rounded-2xl border border-[#2B2B2B]/12 bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
          Portal Luma Marketing
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-[#17545E]">
          {authTab === 'setup'
            ? 'Configuración inicial de Administrador'
            : authTab === 'register'
              ? 'Crea tu cuenta de cliente'
              : 'Inicia sesión en tu portal'}
        </h1>

        <div className="mt-5 flex flex-wrap gap-1 rounded-xl bg-[#F3EFE7] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setErrorMsg('');
            }}
            className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap ${
              authTab === 'login' ? 'bg-[#17545E] text-white' : 'text-[#2B2B2B]/75'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setErrorMsg('');
            }}
            className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap ${
              authTab === 'register' ? 'bg-[#17545E] text-white' : 'text-[#2B2B2B]/75'
            }`}
          >
            Registrarme
          </button>
          {needsInitialSetup && (
            <button
              type="button"
              onClick={() => {
                setAuthTab('setup');
                setErrorMsg('');
              }}
              className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap ${
                authTab === 'setup' ? 'bg-[#E0812F] text-white' : 'text-[#E0812F]'
              }`}
            >
              Primer Admin
            </button>
          )}
        </div>

        {needsInitialSetup && authTab !== 'setup' && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E0812F]/30 bg-[#E0812F]/10 px-4 py-3 text-xs text-[#2B2B2B]">
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#E0812F]" aria-hidden="true" />
              Aún no hay una cuenta administradora configurada.
            </span>
            <button
              type="button"
              onClick={() => setAuthTab('setup')}
              className="cursor-pointer font-bold text-[#17545E] underline whitespace-nowrap"
            >
              Crear ahora
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#C2553D]/30 bg-[#C2553D]/10 px-4 py-3 text-xs font-medium text-[#C2553D]"
          >
            Error: {errorMsg}
          </div>
        )}

        {authTab === 'login' && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#17545E]">
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold text-[#17545E]">
                Contraseña (o clave administrativa)
              </label>
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-3 text-sm font-semibold text-white hover:bg-[#c97024] disabled:opacity-60"
            >
              {loading ? 'Ingresando...' : 'Entrar al portal'}
            </button>
          </form>
        )}

        {authTab === 'register' && (
          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-[#17545E]">
                Nombre completo
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-company" className="block text-xs font-semibold text-[#17545E]">
                Empresa
              </label>
              <input
                id="reg-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#17545E]">
                Correo electrónico
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-pass" className="block text-xs font-semibold text-[#17545E]">
                Contraseña (mínimo 8 caracteres)
              </label>
              <input
                id="reg-pass"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-lg bg-[#17545E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#12424a] disabled:opacity-60"
            >
              {loading ? 'Creando cuenta...' : 'Registrarme'}
            </button>
          </form>
        )}

        {authTab === 'setup' && needsInitialSetup && (
          <form onSubmit={handleBootstrapAdmin} className="mt-6 space-y-4">
            <p className="text-xs leading-relaxed text-[#2B2B2B]/80">
              Crea la primera cuenta administradora para gestionar reportes, leads, blog y
              portafolio. Este formulario se bloquea automáticamente después del primer registro.
            </p>
            <div>
              <label htmlFor="adm-name" className="block text-xs font-semibold text-[#17545E]">
                Nombre completo
              </label>
              <input
                id="adm-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold text-[#17545E]">
                Correo del administrador
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#17545E]">
                Contraseña segura (mínimo 8 caracteres)
              </label>
              <input
                id="adm-pass"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-3 text-sm font-semibold text-white hover:bg-[#c97024] disabled:opacity-60"
            >
              {loading ? 'Configurando...' : 'Crear administrador'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
