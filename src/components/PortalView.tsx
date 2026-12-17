import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { METHODOLOGY_90_DAYS } from '../data/lumaStatic.ts';
import { api } from '../lib/api.ts';
import {
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  formatFirebaseAuthError,
  isUnauthorizedDomainError,
  logOut,
  signInWithGoogle,
} from '../lib/firebase.ts';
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
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsDomainAuth, setNeedsDomainAuth] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [companyInput, setCompanyInput] = useState(currentUser?.company || '');
  const [myLeads, setMyLeads] = useState<Lead[]>([]);

  useEffect(() => {
    if (currentUser) {
      setCompanyInput(currentUser.company);
      if (currentUser.role === 'client') {
        api
          .getMe()
          .then((res) => setMyLeads(res.myLeads))
          .catch(() => undefined);
      }
    } else {
      setMyLeads([]);
    }
  }, [currentUser]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setNeedsDomainAuth(false);
    setLoading(true);
    try {
      await signInWithGoogle();
      const res = await api.getMe();
      onAuthChange(res.user);
      setMyLeads(res.myLeads);
    } catch (err) {
      setNeedsDomainAuth(isUnauthorizedDomainError(err));
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logOut();
    onAuthChange(null);
    setMyLeads([]);
  };

  const handleUpdateCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setProfileFeedback('');
    setErrorMsg('');
    try {
      const res = await api.updateProfile({
        name: currentUser.name,
        company: companyInput.trim() || currentUser.company,
      });
      onAuthChange(res.user);
      setProfileFeedback('Empresa actualizada en tu registro.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar tu empresa.');
    }
  };

  if (currentUser?.role === 'admin') {
    return (
      <AdminDashboard
        currentUser={currentUser}
        onLogout={() => void handleLogout()}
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
            onClick={() => void handleLogout()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-[#2B2B2B]/10 bg-white p-6">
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

            <form
              onSubmit={handleUpdateCompany}
              className="rounded-2xl border border-[#2B2B2B]/10 bg-white p-6"
            >
              <h2 className="text-base font-bold text-[#17545E]">Datos de tu empresa</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                <input
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="Nombre de tu pyme"
                  aria-label="Nombre de tu empresa"
                  className="flex-1 rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2 text-sm text-[#2B2B2B]"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-[#17545E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#12424a]"
                >
                  Guardar empresa
                </button>
              </div>
              {profileFeedback && (
                <p className="mt-2 text-xs font-semibold text-[#17545E]">{profileFeedback}</p>
              )}
            </form>
          </div>

          <div className="rounded-2xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-[#17545E]">Tu plan de primeros 90 días</h2>
            <p className="mt-1 text-xs text-[#2B2B2B]/70">
              Acompañamiento fijo con respuesta en máximo 1 día hábil.
            </p>
            <div className="mt-4 space-y-3">
              {METHODOLOGY_90_DAYS.map((step) => (
                <div
                  key={step.day}
                  className="flex items-start gap-2.5 border-b border-[#2B2B2B]/10 pb-3 last:border-b-0"
                >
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
          Accede al Portal de Clientes y Panel Administrativo
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#2B2B2B]/80">
          Inicia sesión con tu cuenta de Google para consultar el seguimiento de tus diagnósticos o
          administrar los clientes registrados en la base de datos.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#C2553D]/30 bg-[#C2553D]/10 px-4 py-3 text-sm font-medium text-[#C2553D]"
          >
            <p>{errorMsg}</p>
            {needsDomainAuth && typeof window !== 'undefined' && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#2B2B2B]">
                <span className="rounded bg-white px-2 py-1 font-mono text-[#17545E]">
                  {window.location.hostname}
                </span>
                <a
                  href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#17545E] underline underline-offset-2 hover:text-[#E0812F]"
                >
                  Autorizar dominio en Firebase Console
                </a>
              </div>
            )}
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleSignIn()}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-[#17545E] px-5 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#12424a] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
            {loading ? 'Conectando con Google...' : 'Continuar con Google'}
          </button>
        </div>

        <p className="mt-4 text-center text-xs text-[#2B2B2B]/65">
          Tus datos y solicitudes quedan guardados en PostgreSQL de forma segura.
        </p>
      </div>
    </div>
  );
}
