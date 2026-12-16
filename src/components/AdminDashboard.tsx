import {
  BarChart3,
  CreditCard,
  Download,
  FileText,
  FolderKanban,
  LogOut,
  Plus,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api.ts';
import type {
  AdminOverviewPayload,
  BlogPost,
  LeadStatus,
  PolarCheckoutLinks,
  PortfolioCase,
  ServiceRevenueMetric,
  UserPublic,
} from '../types.ts';
import { LumaLogo } from './LumaLogo.tsx';

interface AdminDashboardProps {
  currentUser: UserPublic;
  onLogout: () => void;
  onPublicContentChanged: () => void;
}

type AdminTab = 'reportes' | 'leads' | 'pagos' | 'blog' | 'portafolio' | 'usuarios';

const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  nuevo: 'Nuevo',
  en_contacto: 'En contacto',
  propuesta: 'Propuesta',
  cerrado: 'Cerrado',
};

export function AdminDashboard({
  currentUser,
  onLogout,
  onPublicContentChanged,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('reportes');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Leads state
  const [leadFilter, setLeadFilter] = useState<'todos' | LeadStatus>('todos');
  const [leadSearch, setLeadSearch] = useState('');

  // Metrics edit state
  const [editableMetrics, setEditableMetrics] = useState<ServiceRevenueMetric[]>([]);
  const [savingMetrics, setSavingMetrics] = useState(false);

  // New Blog form state
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<BlogPost['category']>('Estrategia');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postReadTime, setPostReadTime] = useState('4 min de lectura');

  // New Case form state
  const [caseClient, setCaseClient] = useState('');
  const [caseSegment, setCaseSegment] = useState('Comercio minorista');
  const [caseCity, setCaseCity] = useState('São Paulo');
  const [caseService, setCaseService] = useState<PortfolioCase['service']>('Tráfico pago');
  const [caseMetric, setCaseMetric] = useState('');
  const [caseTimeframe, setCaseTimeframe] = useState('90 días');
  const [caseSummary, setCaseSummary] = useState('');

  // Settings form state
  const [whatsappInput, setWhatsappInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [polarLinks, setPolarLinks] = useState<PolarCheckoutLinks>({
    'pkg-sprint-90': '',
    'pkg-fee-continuo': '',
    'pkg-branding-puntual': '',
  });

  const loadOverview = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const overview = await api.getAdminOverview();
      setData(overview);
      setEditableMetrics(overview.analytics.serviceMetrics);
      setWhatsappInput(overview.settings.whatsappNumber);
      setEmailInput(overview.settings.contactEmail);
      setPhoneInput(overview.settings.contactPhone);
      setPolarLinks(overview.settings.polarCheckoutLinks);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error cargando datos del panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const flashSuccess = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 4000);
  };

  const handleSaveMetrics = async () => {
    setSavingMetrics(true);
    setErrorMsg('');
    try {
      const res = await api.updateMetrics(editableMetrics);
      setData((prev) => (prev ? { ...prev, analytics: res.analytics } : prev));
      onPublicContentChanged();
      flashSuccess('Métricas del reporte actualizadas.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron guardar las métricas.');
    } finally {
      setSavingMetrics(false);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['Servicio', 'Ingresos (US$ mil)', 'Variación (%)'],
      ...data.analytics.serviceMetrics.map((m) => [
        m.service,
        m.revenueUsdThousands.toFixed(1),
        `${m.variationPercent > 0 ? '+' : ''}${m.variationPercent}%`,
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luma-reporte-${data.analytics.periodLabel.replace(/\s+/g, '-').toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateLead = async (id: string, status: LeadStatus, notes: string) => {
    try {
      const { lead } = await api.updateLead(id, { status, notes });
      setData((prev) =>
        prev ? { ...prev, leads: prev.leads.map((l) => (l.id === id ? lead : l)) } : prev,
      );
      flashSuccess('Estado del contacto actualizado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error actualizando contacto.');
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      await api.deleteLead(id);
      setData((prev) =>
        prev ? { ...prev, leads: prev.leads.filter((l) => l.id !== id) } : prev,
      );
      flashSuccess('Contacto eliminado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo eliminar el contacto.');
    }
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { post } = await api.createPost({
        title: postTitle,
        category: postCategory,
        excerpt: postExcerpt,
        content: postContent,
        author: currentUser.name,
        readTime: postReadTime,
        published: true,
      });
      setData((prev) => (prev ? { ...prev, posts: [post, ...prev.posts] } : prev));
      setPostTitle('');
      setPostExcerpt('');
      setPostContent('');
      onPublicContentChanged();
      flashSuccess('Artículo publicado en el blog.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo publicar el artículo.');
    }
  };

  const handleTogglePost = async (post: BlogPost) => {
    try {
      const res = await api.updatePost(post.id, { published: !post.published });
      setData((prev) =>
        prev ? { ...prev, posts: prev.posts.map((p) => (p.id === post.id ? res.post : p)) } : prev,
      );
      onPublicContentChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error actualizando visibilidad.');
    }
  };

  const handleDeletePost = async (id: string) => {
    try {
      await api.deletePost(id);
      setData((prev) =>
        prev ? { ...prev, posts: prev.posts.filter((p) => p.id !== id) } : prev,
      );
      onPublicContentChanged();
      flashSuccess('Artículo eliminado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error eliminando artículo.');
    }
  };

  const handleCreateCase = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { caseItem } = await api.createCase({
        clientName: caseClient,
        segment: caseSegment,
        city: caseCity,
        service: caseService,
        headlineMetric: caseMetric,
        timeframe: caseTimeframe,
        summary: caseSummary,
        challenge: 'Falta de claridad en retorno y canales dispersos.',
        solution: 'Plan de 90 días con reporte mensual de una página y seguimiento semanal.',
        featured: false,
      });
      setData((prev) => (prev ? { ...prev, cases: [caseItem, ...prev.cases] } : prev));
      setCaseClient('');
      setCaseMetric('');
      setCaseSummary('');
      onPublicContentChanged();
      flashSuccess('Caso de éxito agregado al portafolio.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo agregar el caso.');
    }
  };

  const handleDeleteCase = async (id: string) => {
    try {
      await api.deleteCase(id);
      setData((prev) =>
        prev ? { ...prev, cases: prev.cases.filter((c) => c.id !== id) } : prev,
      );
      onPublicContentChanged();
      flashSuccess('Caso eliminado del portafolio.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error eliminando caso.');
    }
  };

  const handleRoleChange = async (userId: string, role: 'admin' | 'client') => {
    try {
      const { user } = await api.updateUserRole(userId, role);
      setData((prev) =>
        prev ? { ...prev, users: prev.users.map((u) => (u.id === userId ? user : u)) } : prev,
      );
      flashSuccess('Rol de usuario actualizado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cambiar el rol.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { settings } = await api.updateSettings({
        whatsappNumber: whatsappInput,
        contactEmail: emailInput,
        contactPhone: phoneInput,
        polarCheckoutLinks: polarLinks,
      });
      setData((prev) => (prev ? { ...prev, settings } : prev));
      onPublicContentChanged();
      flashSuccess('Configuración guardada correctamente.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error guardando configuración.');
    }
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="h-24 animate-pulse rounded-2xl bg-white" />
        <div className="mt-6 h-80 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const maxRevenue = Math.max(
    ...data.analytics.serviceMetrics.map((m) => m.revenueUsdThousands),
    100,
  );

  const filteredLeads = data.leads.filter((lead) => {
    const matchesStatus = leadFilter === 'todos' || lead.status === leadFilter;
    const q = leadSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      lead.name.toLowerCase().includes(q) ||
      lead.company.toLowerCase().includes(q) ||
      lead.email.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      {/* Official Luma Petrol Dashboard Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#17545E] px-6 py-5 text-white">
        <div className="flex items-center gap-4">
          <LumaLogo variant="light" />
          <div className="border-l border-white/20 pl-4">
            <h1 className="text-base font-bold text-white sm:text-lg">
              Luma · Panel Administrativo y Reportes ({data.analytics.periodLabel})
            </h1>
            <p className="text-xs text-white/75">
              Sesión: {currentUser.name} ({currentUser.email})
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/25 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#C2553D]/30 bg-[#C2553D]/10 px-4 py-3 text-sm font-medium text-[#C2553D]"
        >
          Error: {errorMsg}
        </div>
      )}

      {feedbackMsg && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-[#17545E]/25 bg-white px-4 py-3 text-sm font-semibold text-[#17545E]"
        >
          {feedbackMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'reportes', label: 'Reportes y Métricas', icon: BarChart3 },
            { id: 'leads', label: `Leads (${data.leads.length})`, icon: Users },
            { id: 'pagos', label: `Pagos Polar (${data.orders.length})`, icon: CreditCard },
            { id: 'blog', label: `Blog (${data.posts.length})`, icon: FileText },
            { id: 'portafolio', label: `Portafolio (${data.cases.length})`, icon: FolderKanban },
            { id: 'usuarios', label: 'Usuarios y WhatsApp', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                active
                  ? 'bg-[#17545E] text-white'
                  : 'border border-[#2B2B2B]/12 bg-white text-[#2B2B2B] hover:border-[#17545E]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: REPORTS & CHARTS (Manual de Identidad Visual p. 6-7) */}
      {tab === 'reportes' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#2B2B2B]/65 uppercase">
                Facturación
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#17545E] tabular-nums">
                {data.analytics.totalRevenueLabel}
              </p>
            </div>
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#2B2B2B]/65 uppercase">
                Tráfico pago
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#E0812F] tabular-nums">
                {data.analytics.paidTrafficGrowthLabel}
              </p>
            </div>
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#2B2B2B]/65 uppercase">
                Clientes perdidos
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#C2553D] tabular-nums">
                {data.analytics.churnRatePercent} %
              </p>
            </div>
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#2B2B2B]/65 uppercase">
                Consultas IA / Leads
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#17545E] tabular-nums">
                {data.chatInteractionsCount} / {data.leads.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Straight Flat Bar Chart (No 3D, No shadow, 1 Orange Highlight, Red for drops) */}
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#17545E]">
                    Ingresos por servicio (US$ mil)
                  </h2>
                  <p className="text-xs text-[#2B2B2B]/65">
                    Naranja destaca el canal principal · Rojo indica caída en el período
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2B2B2B]/15 px-3 py-1.5 text-xs font-semibold text-[#17545E] hover:bg-[#F3EFE7]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Exportar CSV
                </button>
              </div>

              <div className="mt-8 flex h-64 items-end gap-4 border-b border-[#2B2B2B]/15 px-2 pb-2 sm:gap-8">
                {data.analytics.serviceMetrics.map((item) => {
                  const pct = Math.max(12, Math.round((item.revenueUsdThousands / maxRevenue) * 100));
                  const barColor =
                    item.variationPercent < 0
                      ? '#C2553D'
                      : item.highlight
                        ? '#E0812F'
                        : '#17545E';
                  return (
                    <div key={item.id} className="flex flex-1 flex-col items-center justify-end h-full">
                      <span className="mb-2 text-xs font-semibold text-[#2B2B2B] tabular-nums">
                        {item.revenueUsdThousands.toFixed(1).replace('.', ',')}
                      </span>
                      <div
                        className="w-full max-w-[96px]"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-4 px-2 sm:gap-8">
                {data.analytics.serviceMetrics.map((item) => (
                  <p
                    key={item.id}
                    className="flex-1 text-center text-xs font-medium text-[#2B2B2B]/80"
                  >
                    {item.service}
                  </p>
                ))}
              </div>
              <p className="mt-4 text-[11px] font-semibold tracking-wider text-[#2B2B2B]/55 uppercase">
                Fuente: Finanzas Luma
              </p>
            </div>

            {/* Editable Luma Official Table */}
            <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-bold text-[#17545E]">
                Tabla de ingresos y variación
              </h2>
              <p className="mt-1 text-xs text-[#2B2B2B]/65">
                Ajusta las cifras mensuales y guarda para actualizar el reporte.
              </p>

              <div className="mt-4 overflow-x-auto rounded-lg border border-[#2B2B2B]/10">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#17545E] text-white">
                      <th className="px-3 py-2.5 font-semibold">Servicio</th>
                      <th className="px-3 py-2.5 text-right font-semibold">US$ mil</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Var. %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {editableMetrics.map((row, idx) => (
                      <tr
                        key={row.id}
                        className={idx % 2 === 1 ? 'bg-[#F3EFE7]' : 'bg-white'}
                      >
                        <td className="px-3 py-2.5 font-medium text-[#2B2B2B]">{row.service}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            aria-label={`Ingresos en miles de dólares para ${row.service}`}
                            value={row.revenueUsdThousands}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEditableMetrics((prev) =>
                                prev.map((m) =>
                                  m.id === row.id ? { ...m, revenueUsdThousands: val } : m,
                                ),
                              );
                            }}
                            className="w-20 rounded border border-[#2B2B2B]/20 bg-white px-2 py-1 text-right text-xs font-mono tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="1"
                            aria-label={`Variación porcentual para ${row.service}`}
                            value={row.variationPercent}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEditableMetrics((prev) =>
                                prev.map((m) =>
                                  m.id === row.id ? { ...m, variationPercent: val } : m,
                                ),
                              );
                            }}
                            className={`w-16 rounded border border-[#2B2B2B]/20 bg-white px-2 py-1 text-right text-xs font-mono font-semibold tabular-nums ${
                              row.variationPercent < 0 ? 'text-[#C2553D]' : 'text-[#17545E]'
                            }`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                disabled={savingMetrics}
                onClick={() => void handleSaveMetrics()}
                className="mt-4 w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#c97024] disabled:opacity-60"
              >
                {savingMetrics ? 'Guardando...' : 'Actualizar reporte'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LEADS */}
      {tab === 'leads' && (
        <div className="mt-6 rounded-xl border border-[#2B2B2B]/10 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-lg font-bold text-[#17545E]">
              Solicitudes y prospectos recibidos
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder="Buscar nombre, empresa o correo..."
                className="rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/50 px-3 py-2 text-sm focus:border-[#17545E] focus:bg-white focus:outline-none"
              />
              <select
                aria-label="Filtrar leads por estado"
                value={leadFilter}
                onChange={(e) => setLeadFilter(e.target.value as 'todos' | LeadStatus)}
                className="rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/50 px-3 py-2 text-sm"
              >
                <option value="todos">Todos los estados</option>
                <option value="nuevo">Nuevo</option>
                <option value="en_contacto">En contacto</option>
                <option value="propuesta">Propuesta</option>
                <option value="cerrado">Cerrado</option>
              </select>
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <p className="mt-6 text-sm text-[#2B2B2B]/70">
              No hay solicitudes que coincidan con este filtro.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {filteredLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-xl border border-[#2B2B2B]/12 bg-[#F3EFE7]/50 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#2B2B2B]/65">
                        {lead.company} · {lead.segment} · {lead.serviceInterest} · {lead.planType}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-[#17545E]">
                        {lead.name} ({lead.email})
                      </h3>
                      {lead.phone && (
                        <p className="text-xs text-[#2B2B2B]/75 tabular-nums">Tel: {lead.phone}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Estado de ${lead.name}`}
                        value={lead.status}
                        onChange={(e) =>
                          void handleUpdateLead(lead.id, e.target.value as LeadStatus, lead.notes)
                        }
                        className="rounded-lg border border-[#2B2B2B]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#17545E]"
                      >
                        {(Object.keys(LEAD_STATUS_LABEL) as LeadStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {LEAD_STATUS_LABEL[st]}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => void handleDeleteLead(lead.id)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#C2553D]/30 text-[#C2553D] hover:bg-[#C2553D]/10"
                        aria-label={`Eliminar contacto ${lead.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-[#2B2B2B]/90">{lead.message}</p>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      defaultValue={lead.notes}
                      placeholder="Nota interna de seguimiento..."
                      onBlur={(e) => {
                        if (e.target.value !== lead.notes) {
                          void handleUpdateLead(lead.id, lead.status, e.target.value);
                        }
                      }}
                      className="flex-1 rounded-lg border border-[#2B2B2B]/15 bg-white px-3 py-1.5 text-xs text-[#2B2B2B]"
                    />
                    <span className="text-[11px] text-[#2B2B2B]/60 tabular-nums">
                      Recibido: {lead.createdAt.slice(0, 10)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2B: PAGOS POLAR */}
      {tab === 'pagos' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-7">
            <h2 className="text-lg font-bold text-[#17545E]">Órdenes y pagos en Polar</h2>
            <p className="mt-1 text-xs text-[#2B2B2B]/65">
              Registro de sesiones generadas y pagos confirmados mediante API o webhook.
            </p>

            {data.orders.length === 0 ? (
              <div className="mt-5 rounded-xl bg-[#F3EFE7] p-6 text-sm text-[#2B2B2B]/80">
                Aún no se han generado pagos desde los planes. Cuando un cliente haga clic en
                &ldquo;Contratar y pagar con Polar&rdquo;, aparecerá aquí su estado.
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-lg border border-[#2B2B2B]/10">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#17545E] text-white">
                      <th className="px-3.5 py-2.5 font-semibold">Plan</th>
                      <th className="px-3.5 py-2.5 font-semibold">Cliente</th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">Monto</th>
                      <th className="px-3.5 py-2.5 font-semibold">Estado</th>
                      <th className="px-3.5 py-2.5 font-semibold">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders.map((ord, idx) => (
                      <tr key={ord.id} className={idx % 2 === 1 ? 'bg-[#F3EFE7]' : 'bg-white'}>
                        <td className="px-3.5 py-2.5 font-medium text-[#17545E]">
                          {ord.packageName}
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-[#2B2B2B]/80">
                          {ord.customerEmail || ord.customerName || 'Invitado'}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums">
                          {ord.amountCents > 0
                            ? `${ord.currency} ${(ord.amountCents / 100).toFixed(2)}`
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-xs font-semibold">
                          <span
                            className={
                              ord.status === 'paid'
                                ? 'text-[#17545E]'
                                : ord.status === 'failed'
                                  ? 'text-[#C2553D]'
                                  : 'text-[#E0812F]'
                            }
                          >
                            {ord.status === 'paid'
                              ? 'Pagado'
                              : ord.status === 'failed'
                                ? 'Fallido'
                                : 'Pendiente'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-[#2B2B2B]/65 tabular-nums">
                          {ord.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5"
          >
            <h2 className="text-lg font-bold text-[#17545E]">Checkout Links de Polar</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#2B2B2B]/70">
              Pega los Checkout Links públicos creados en Polar (<span className="font-mono">https://buy.polar.sh/...</span>) para habilitar los botones de inmediato, o configura{' '}
              <span className="font-mono">POLAR_ACCESS_TOKEN</span> y los IDs de producto en Secrets.
            </p>

            <div className="mt-4 rounded-lg bg-[#F3EFE7] px-3.5 py-2.5 text-xs text-[#2B2B2B]">
              <p>
                API Polar en servidor:{' '}
                <strong className="text-[#17545E]">
                  {data.polarServerStatus.apiConfigured
                    ? `Activa (${data.polarServerStatus.serverMode})`
                    : 'Pendiente en Secrets'}
                </strong>
              </p>
              <p className="mt-0.5">
                Webhook firmado:{' '}
                <strong className="text-[#17545E]">
                  {data.polarServerStatus.webhookConfigured ? 'Activo' : 'Pendiente en Secrets'}
                </strong>
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Aceleración Inicial 90 Días
                </label>
                <input
                  type="url"
                  placeholder="https://buy.polar.sh/..."
                  value={polarLinks['pkg-sprint-90']}
                  onChange={(e) =>
                    setPolarLinks((prev) => ({ ...prev, 'pkg-sprint-90': e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Fee Mensual de Crecimiento
                </label>
                <input
                  type="url"
                  placeholder="https://buy.polar.sh/..."
                  value={polarLinks['pkg-fee-continuo']}
                  onChange={(e) =>
                    setPolarLinks((prev) => ({ ...prev, 'pkg-fee-continuo': e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Proyecto Puntual de Branding
                </label>
                <input
                  type="url"
                  placeholder="https://buy.polar.sh/..."
                  value={polarLinks['pkg-branding-puntual']}
                  onChange={(e) =>
                    setPolarLinks((prev) => ({ ...prev, 'pkg-branding-puntual': e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#c97024]"
              >
                Guardar enlaces de Polar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: BLOG CMS */}
      {tab === 'blog' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreatePost}
            className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#17545E]">
              <Plus className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
              Publicar artículo en el blog
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">Título *</label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Categoría</label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as BlogPost['category'])}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  >
                    <option value="Estrategia">Estrategia</option>
                    <option value="Tráfico pago">Tráfico pago</option>
                    <option value="Redes sociales">Redes sociales</option>
                    <option value="Contenido">Contenido</option>
                    <option value="Branding">Branding</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Lectura</label>
                  <input
                    type="text"
                    value={postReadTime}
                    onChange={(e) => setPostReadTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">Resumen *</label>
                <textarea
                  rows={2}
                  required
                  value={postExcerpt}
                  onChange={(e) => setPostExcerpt(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">Contenido *</label>
                <textarea
                  rows={5}
                  required
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#c97024]"
              >
                Publicar artículo
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.posts.map((post) => (
              <div
                key={post.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#2B2B2B]/10 bg-white p-5"
              >
                <div>
                  <p className="text-xs font-medium text-[#2B2B2B]/65">
                    {post.category} · {post.publishedAt} ·{' '}
                    {post.published ? 'Publicado' : 'Oculto'}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[#17545E]">{post.title}</h3>
                  <p className="mt-1 text-xs text-[#2B2B2B]/80">{post.excerpt}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTogglePost(post)}
                    className="cursor-pointer rounded-lg border border-[#2B2B2B]/15 px-3 py-1.5 text-xs font-semibold text-[#17545E] hover:bg-[#F3EFE7]"
                  >
                    {post.published ? 'Ocultar' : 'Publicar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePost(post.id)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#C2553D]/30 text-[#C2553D] hover:bg-[#C2553D]/10"
                    aria-label={`Eliminar artículo ${post.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PORTFOLIO CMS */}
      {tab === 'portafolio' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateCase}
            className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#17545E]">
              <Plus className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
              Agregar caso de éxito
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">Cliente *</label>
                <input
                  type="text"
                  required
                  value={caseClient}
                  onChange={(e) => setCaseClient(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Servicio</label>
                  <select
                    value={caseService}
                    onChange={(e) => setCaseService(e.target.value as PortfolioCase['service'])}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  >
                    <option value="Tráfico pago">Tráfico pago</option>
                    <option value="Redes sociales">Redes sociales</option>
                    <option value="Contenido">Contenido</option>
                    <option value="Branding">Branding</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Ciudad</label>
                  <input
                    type="text"
                    value={caseCity}
                    onChange={(e) => setCaseCity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Segmento</label>
                  <input
                    type="text"
                    value={caseSegment}
                    onChange={(e) => setCaseSegment(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17545E]">Plazo</label>
                  <input
                    type="text"
                    value={caseTimeframe}
                    onChange={(e) => setCaseTimeframe(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Resultado logrado (en cifras) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. +42 % en ventas locales"
                  value={caseMetric}
                  onChange={(e) => setCaseMetric(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">Resumen *</label>
                <textarea
                  rows={3}
                  required
                  value={caseSummary}
                  onChange={(e) => setCaseSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#c97024]"
              >
                Guardar caso
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.cases.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#2B2B2B]/10 bg-white p-5"
              >
                <div>
                  <p className="text-xs font-medium text-[#2B2B2B]/65">
                    {item.service} · {item.segment} · {item.city}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[#17545E]">
                    {item.clientName} —{' '}
                    <span className="text-[#E0812F]">{item.headlineMetric}</span>
                  </h3>
                  <p className="mt-1 text-xs text-[#2B2B2B]/80">{item.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCase(item.id)}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#C2553D]/30 text-[#C2553D] hover:bg-[#C2553D]/10"
                  aria-label={`Eliminar caso ${item.clientName}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: USERS & SETTINGS */}
      {tab === 'usuarios' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-7">
            <h2 className="text-lg font-bold text-[#17545E]">Usuarios registrados</h2>
            <p className="mt-1 text-xs text-[#2B2B2B]/65">
              Administra permisos de acceso al portal y panel administrativo.
            </p>
            <div className="mt-4 overflow-x-auto rounded-lg border border-[#2B2B2B]/10">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#17545E] text-white">
                    <th className="px-4 py-2.5 font-semibold">Nombre</th>
                    <th className="px-4 py-2.5 font-semibold">Correo</th>
                    <th className="px-4 py-2.5 font-semibold">Rol</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u, idx) => (
                    <tr key={u.id} className={idx % 2 === 1 ? 'bg-[#F3EFE7]' : 'bg-white'}>
                      <td className="px-4 py-2.5 font-medium text-[#17545E]">{u.name}</td>
                      <td className="px-4 py-2.5 text-[#2B2B2B]/80">{u.email}</td>
                      <td className="px-4 py-2.5">
                        <select
                          aria-label={`Rol de ${u.name}`}
                          disabled={u.id === currentUser.id}
                          value={u.role}
                          onChange={(e) =>
                            void handleRoleChange(u.id, e.target.value as 'admin' | 'client')
                          }
                          className="rounded border border-[#2B2B2B]/20 bg-white px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
                        >
                          <option value="client">Cliente</option>
                          <option value="admin">Administrador</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="rounded-xl border border-[#2B2B2B]/10 bg-white p-6 lg:col-span-5"
          >
            <h2 className="text-lg font-bold text-[#17545E]">Canales de WhatsApp y Contacto</h2>
            <p className="mt-1 text-xs text-[#2B2B2B]/65">
              Configura el número de WhatsApp Business (solo dígitos con código de país).
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Número WhatsApp Business
                </label>
                <input
                  type="text"
                  placeholder="Ej. 5511999999999"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Correo comercial
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17545E]">
                  Teléfono visible
                </label>
                <input
                  type="text"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-[#17545E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#12424a]"
              >
                Guardar configuración
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
