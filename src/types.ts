export type UserRole = 'admin' | 'client';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  company: string;
  role: UserRole;
  createdAt: string;
}

export type LeadStatus = 'nuevo' | 'en_contacto' | 'propuesta' | 'cerrado';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  segment: string;
  serviceInterest: string;
  planType: 'Fee mensual' | 'Proyecto puntual' | 'Por definir';
  message: string;
  status: LeadStatus;
  notes: string;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: 'Tráfico pago' | 'Redes sociales' | 'Contenido' | 'Branding' | 'Estrategia';
  author: string;
  readTime: string;
  publishedAt: string;
  published: boolean;
  imageUrl?: string;
}

export interface PortfolioCase {
  id: string;
  clientName: string;
  segment: string;
  city: string;
  service: 'Tráfico pago' | 'Redes sociales' | 'Contenido' | 'Branding';
  headlineMetric: string;
  summary: string;
  challenge: string;
  solution: string;
  timeframe: string;
  imageUrl?: string;
  featured: boolean;
}

export interface ServiceRevenueMetric {
  id: string;
  service: string;
  revenueUsdThousands: number;
  variationPercent: number;
  highlight?: boolean;
}

export interface AgencyAnalytics {
  periodLabel: string;
  totalRevenueLabel: string;
  paidTrafficGrowthLabel: string;
  churnRatePercent: number;
  activeAccounts: number;
  teamMembers: number;
  serviceMetrics: ServiceRevenueMetric[];
}

export type PolarPackageId = 'pkg-sprint-90' | 'pkg-fee-continuo' | 'pkg-branding-puntual';

export interface PolarCheckoutLinks {
  'pkg-sprint-90': string;
  'pkg-fee-continuo': string;
  'pkg-branding-puntual': string;
}

export type PolarOrderStatus = 'pending' | 'paid' | 'failed';

export interface PolarOrderRecord {
  id: string;
  checkoutId: string;
  packageId: PolarPackageId | string;
  packageName: string;
  customerEmail: string;
  customerName: string;
  amountCents: number;
  currency: string;
  status: PolarOrderStatus;
  source: 'api' | 'webhook' | 'link';
  createdAt: string;
  updatedAt: string;
}

export interface AgencySettings {
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  headquarters: string;
  responseSla: string;
  polarCheckoutLinks: PolarCheckoutLinks;
}

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface PublicContentPayload {
  posts: BlogPost[];
  cases: PortfolioCase[];
  analytics: AgencyAnalytics;
  settings: AgencySettings;
  polarPackageReady: Record<PolarPackageId, boolean>;
}

export interface AdminOverviewPayload {
  leads: Lead[];
  posts: BlogPost[];
  cases: PortfolioCase[];
  users: UserPublic[];
  orders: PolarOrderRecord[];
  analytics: AgencyAnalytics;
  settings: AgencySettings;
  polarServerStatus: {
    apiConfigured: boolean;
    webhookConfigured: boolean;
    serverMode: string;
  };
  chatInteractionsCount: number;
}
