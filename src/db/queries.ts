import { asc, count, desc, eq } from 'drizzle-orm';
import { DEFAULT_PUBLIC_CONTENT } from '../data/lumaStatic.ts';
import type {
  AgencyAnalytics,
  AgencySettings,
  BlogPost,
  Lead,
  LeadStatus,
  PolarOrderRecord,
  PolarPackageId,
  PortfolioCase,
  ServiceRevenueMetric,
  UserPublic,
  UserRole,
} from '../types.ts';
import { db } from './index.ts';
import {
  agencySettings,
  cases,
  clients,
  orders,
  posts,
  serviceMetrics,
  users,
} from './schema.ts';

const OWNER_ADMIN_EMAILS = new Set(['invcoravida@gmail.com', 'milena.gutierrezc@gmail.com']);
const DEFAULT_WHATSAPP_NUMBER = '573106063653';
const DEFAULT_SPRINT_90_LINK =
  'https://sandbox-api.polar.sh/v1/checkout-links/polar_cl_qJLvl59quBcOaa8gOif6YlPfTLxPvntrMgg5D2XpYUp/redirect';

function sanitizeWhatsappDigits(raw?: string | null): string {
  const trimmed = raw?.trim() ?? '';
  return /^\d{8,16}$/.test(trimmed) ? trimmed : DEFAULT_WHATSAPP_NUMBER;
}

let seedPromise: Promise<void> | null = null;

export function parsePositiveIntId(rawId: string | undefined): number | null {
  if (!rawId || !/^\d+$/.test(rawId)) return null;
  const num = Number(rawId);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function wrapDbError(context: string, error: unknown): never {
  console.error(`[Cloud SQL] ${context}:`, error);
  throw new Error('Error en la base de datos. Intenta nuevamente en unos segundos.', {
    cause: error,
  });
}

function mapUserRow(row: typeof users.$inferSelect): UserPublic {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    company: row.company,
    role: row.role === 'admin' ? 'admin' : 'client',
    createdAt: row.createdAt.toISOString(),
  };
}

function mapClientRow(row: typeof clients.$inferSelect): Lead {
  const validStatus: LeadStatus =
    row.status === 'en_contacto' || row.status === 'propuesta' || row.status === 'cerrado'
      ? row.status
      : 'nuevo';
  const validPlan: Lead['planType'] =
    row.planType === 'Fee mensual' || row.planType === 'Proyecto puntual'
      ? row.planType
      : 'Por definir';
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    segment: row.segment,
    serviceInterest: row.serviceInterest,
    planType: validPlan,
    message: row.message,
    status: validStatus,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapOrderRow(row: typeof orders.$inferSelect): PolarOrderRecord {
  const status: PolarOrderRecord['status'] =
    row.status === 'paid' || row.status === 'failed' ? row.status : 'pending';
  const source: PolarOrderRecord['source'] =
    row.source === 'api' || row.source === 'webhook' ? row.source : 'link';
  return {
    id: String(row.id),
    checkoutId: row.checkoutId,
    packageId: row.packageId,
    packageName: row.packageName,
    customerEmail: row.customerEmail,
    customerName: row.customerName,
    amountCents: row.amountCents,
    currency: row.currency,
    status,
    source,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapPostRow(row: typeof posts.$inferSelect): BlogPost {
  const category =
    row.category === 'Tráfico pago' ||
    row.category === 'Redes sociales' ||
    row.category === 'Contenido' ||
    row.category === 'Branding'
      ? row.category
      : 'Estrategia';
  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category,
    author: row.author,
    readTime: row.readTime,
    publishedAt: row.publishedAt,
    published: row.published,
    imageUrl: row.imageUrl ?? undefined,
  };
}

function mapCaseRow(row: typeof cases.$inferSelect): PortfolioCase {
  const service =
    row.service === 'Redes sociales' ||
    row.service === 'Contenido' ||
    row.service === 'Branding'
      ? row.service
      : 'Tráfico pago';
  return {
    id: String(row.id),
    clientName: row.clientName,
    segment: row.segment,
    city: row.city,
    service,
    headlineMetric: row.headlineMetric,
    summary: row.summary,
    challenge: row.challenge,
    solution: row.solution,
    timeframe: row.timeframe,
    imageUrl: row.imageUrl ?? undefined,
    featured: row.featured,
  };
}

function mapSettingsRow(row: typeof agencySettings.$inferSelect): AgencySettings {
  return {
    whatsappNumber: sanitizeWhatsappDigits(row.whatsappNumber),
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    headquarters: row.headquarters,
    responseSla: row.responseSla,
    polarCheckoutLinks: {
      'pkg-sprint-90': row.polarLinkSprint90 || DEFAULT_SPRINT_90_LINK,
      'pkg-fee-continuo': row.polarLinkFeeContinuo || '',
      'pkg-branding-puntual': row.polarLinkBrandingPuntual || '',
    },
  };
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const [{ total: settingsCount }] = await db
          .select({ total: count() })
          .from(agencySettings);

        if (settingsCount === 0) {
          await db
            .insert(agencySettings)
            .values({
              id: 1,
              whatsappNumber: sanitizeWhatsappDigits(process.env.VITE_WHATSAPP_NUMBER),
              contactEmail: DEFAULT_PUBLIC_CONTENT.settings.contactEmail,
              contactPhone: DEFAULT_PUBLIC_CONTENT.settings.contactPhone,
              headquarters: DEFAULT_PUBLIC_CONTENT.settings.headquarters,
              responseSla: DEFAULT_PUBLIC_CONTENT.settings.responseSla,
              polarLinkSprint90: DEFAULT_SPRINT_90_LINK,
              polarLinkFeeContinuo: '',
              polarLinkBrandingPuntual: '',
              chatInteractionsCount: 0,
            })
            .onConflictDoNothing();
        }

        const [{ total: metricsCount }] = await db.select({ total: count() }).from(serviceMetrics);
        if (metricsCount === 0) {
          await db
            .insert(serviceMetrics)
            .values(
              DEFAULT_PUBLIC_CONTENT.analytics.serviceMetrics.map((m) => ({
                metricKey: m.id,
                service: m.service,
                revenueUsdThousands: m.revenueUsdThousands,
                variationPercent: m.variationPercent,
                highlight: Boolean(m.highlight),
              })),
            )
            .onConflictDoNothing();
        }

        const [{ total: postsCount }] = await db.select({ total: count() }).from(posts);
        if (postsCount === 0) {
          await db
            .insert(posts)
            .values(
              DEFAULT_PUBLIC_CONTENT.posts.map((p) => ({
                slug: p.slug,
                title: p.title,
                excerpt: p.excerpt,
                content: p.content,
                category: p.category,
                author: p.author,
                readTime: p.readTime,
                publishedAt: p.publishedAt,
                published: p.published,
                imageUrl: p.imageUrl ?? null,
              })),
            )
            .onConflictDoNothing();
        }

        const [{ total: casesCount }] = await db.select({ total: count() }).from(cases);
        if (casesCount === 0) {
          await db.insert(cases).values(
            DEFAULT_PUBLIC_CONTENT.cases.map((c) => ({
              clientName: c.clientName,
              segment: c.segment,
              city: c.city,
              service: c.service,
              headlineMetric: c.headlineMetric,
              summary: c.summary,
              challenge: c.challenge,
              solution: c.solution,
              timeframe: c.timeframe,
              imageUrl: c.imageUrl ?? null,
              featured: c.featured,
            })),
          );
        }

        const [{ total: clientsCount }] = await db.select({ total: count() }).from(clients);
        if (clientsCount === 0) {
          await db.insert(clients).values([
            {
              name: 'Camila Ferreira',
              email: 'camila@cafeserrano.example',
              phone: '+55 11 90000-0101',
              company: 'Café Serrano',
              segment: 'Alimentación',
              serviceInterest: 'Tráfico pago',
              planType: 'Fee mensual',
              message:
                'Queremos aumentar los pedidos online en São Paulo capital durante el próximo trimestre.',
              status: 'en_contacto',
              notes: 'Reunión inicial agendada con Diego Santana para revisar inversión actual.',
            },
            {
              name: 'Marcelo Azevedo',
              email: 'marcelo@clinicavida.example',
              phone: '+55 19 90000-0202',
              company: 'Clínica Vida Campinas',
              segment: 'Salud',
              serviceInterest: 'Branding',
              planType: 'Proyecto puntual',
              message:
                'Buscamos renovar nuestra identidad visual y ordenar la comunicación en redes sociales.',
              status: 'propuesta',
              notes: 'Propuesta de sprint de branding + plan de 90 días enviada por Bianca Lopes.',
            },
          ]);
        }
      } catch (error) {
        seedPromise = null;
        wrapDbError('ensureSeeded', error);
      }
    })();
  }
  await seedPromise;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
): Promise<UserPublic> {
  try {
    await ensureSeeded();
    const cleanEmail = email.trim().toLowerCase();
    const fallbackName = displayName?.trim() || cleanEmail.split('@')[0] || 'Cliente Luma';

    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const [{ total: adminCount }] = await db
      .select({ total: count() })
      .from(users)
      .where(eq(users.role, 'admin'));

    const shouldBeAdmin =
      existing[0]?.role === 'admin' ||
      OWNER_ADMIN_EMAILS.has(cleanEmail) ||
      adminCount === 0;

    const assignedRole: UserRole = shouldBeAdmin ? 'admin' : 'client';

    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        name: fallbackName,
        company: assignedRole === 'admin' ? 'Luma Marketing' : 'Pyme aliada',
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          name: existing[0]?.name || fallbackName,
          ...(shouldBeAdmin ? { role: 'admin' } : {}),
        },
      })
      .returning();

    return mapUserRow(result[0]);
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

export async function listAllUsers(): Promise<UserPublic[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(users).orderBy(asc(users.id));
    return rows.map(mapUserRow);
  } catch (error) {
    wrapDbError('listAllUsers', error);
  }
}

export async function updateUserRoleById(id: number, role: UserRole): Promise<UserPublic | null> {
  try {
    const updated = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, id))
      .returning();
    return updated[0] ? mapUserRow(updated[0]) : null;
  } catch (error) {
    wrapDbError('updateUserRoleById', error);
  }
}

export async function updateUserProfileCompany(
  uid: string,
  name: string,
  company: string,
): Promise<UserPublic | null> {
  try {
    const updated = await db
      .update(users)
      .set({ name, company })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] ? mapUserRow(updated[0]) : null;
  } catch (error) {
    wrapDbError('updateUserProfileCompany', error);
  }
}

export async function getAgencySettingsRow(): Promise<{
  settings: AgencySettings;
  chatInteractionsCount: number;
}> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(agencySettings).where(eq(agencySettings.id, 1)).limit(1);
    const row = rows[0];
    if (!row) {
      return { settings: DEFAULT_PUBLIC_CONTENT.settings, chatInteractionsCount: 0 };
    }
    return {
      settings: mapSettingsRow(row),
      chatInteractionsCount: row.chatInteractionsCount,
    };
  } catch (error) {
    wrapDbError('getAgencySettingsRow', error);
  }
}

export async function updateAgencySettingsRow(patch: {
  whatsappNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  polarCheckoutLinks?: Partial<Record<PolarPackageId, string>>;
}): Promise<AgencySettings> {
  try {
    await ensureSeeded();
    const current = await getAgencySettingsRow();
    const updated = await db
      .update(agencySettings)
      .set({
        whatsappNumber:
          patch.whatsappNumber !== undefined
            ? patch.whatsappNumber
            : current.settings.whatsappNumber,
        contactEmail: patch.contactEmail || current.settings.contactEmail,
        contactPhone: patch.contactPhone || current.settings.contactPhone,
        polarLinkSprint90:
          patch.polarCheckoutLinks?.['pkg-sprint-90'] !== undefined
            ? patch.polarCheckoutLinks['pkg-sprint-90']
            : current.settings.polarCheckoutLinks['pkg-sprint-90'],
        polarLinkFeeContinuo:
          patch.polarCheckoutLinks?.['pkg-fee-continuo'] !== undefined
            ? patch.polarCheckoutLinks['pkg-fee-continuo']
            : current.settings.polarCheckoutLinks['pkg-fee-continuo'],
        polarLinkBrandingPuntual:
          patch.polarCheckoutLinks?.['pkg-branding-puntual'] !== undefined
            ? patch.polarCheckoutLinks['pkg-branding-puntual']
            : current.settings.polarCheckoutLinks['pkg-branding-puntual'],
      })
      .where(eq(agencySettings.id, 1))
      .returning();

    return mapSettingsRow(updated[0]);
  } catch (error) {
    wrapDbError('updateAgencySettingsRow', error);
  }
}

export async function incrementChatCount(): Promise<void> {
  try {
    await ensureSeeded();
    const current = await getAgencySettingsRow();
    await db
      .update(agencySettings)
      .set({ chatInteractionsCount: current.chatInteractionsCount + 1 })
      .where(eq(agencySettings.id, 1));
  } catch (error) {
    wrapDbError('incrementChatCount', error);
  }
}

export async function getAnalyticsData(): Promise<AgencyAnalytics> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(serviceMetrics).orderBy(asc(serviceMetrics.id));
    const serviceMetricsList: ServiceRevenueMetric[] = rows.map((r) => ({
      id: r.metricKey,
      service: r.service,
      revenueUsdThousands: r.revenueUsdThousands,
      variationPercent: r.variationPercent,
      highlight: r.highlight,
    }));

    const totalThousands = serviceMetricsList.reduce((sum, m) => sum + m.revenueUsdThousands, 0);
    const totalLabel =
      totalThousands > 0
        ? `US$ ${(totalThousands / 1000).toFixed(2).replace('.', ',')} mi`
        : DEFAULT_PUBLIC_CONTENT.analytics.totalRevenueLabel;

    const paidMetric = serviceMetricsList.find((m) => m.id === 'srv-1');
    const paidGrowthLabel = paidMetric
      ? `${paidMetric.variationPercent >= 0 ? '+' : ''}${paidMetric.variationPercent} %`
      : DEFAULT_PUBLIC_CONTENT.analytics.paidTrafficGrowthLabel;

    return {
      ...DEFAULT_PUBLIC_CONTENT.analytics,
      totalRevenueLabel: totalLabel,
      paidTrafficGrowthLabel: paidGrowthLabel,
      serviceMetrics: serviceMetricsList,
    };
  } catch (error) {
    wrapDbError('getAnalyticsData', error);
  }
}

export async function updateServiceMetricsRows(
  incoming: Array<{ id: string; revenueUsdThousands: number; variationPercent: number }>,
): Promise<AgencyAnalytics> {
  try {
    await ensureSeeded();
    for (const item of incoming) {
      const rev = Number(item.revenueUsdThousands);
      const varPct = Number(item.variationPercent);
      if (!Number.isNaN(rev) && rev >= 0 && !Number.isNaN(varPct)) {
        await db
          .update(serviceMetrics)
          .set({
            revenueUsdThousands: Math.round(rev * 10) / 10,
            variationPercent: Math.round(varPct),
          })
          .where(eq(serviceMetrics.metricKey, item.id));
      }
    }
    return getAnalyticsData();
  } catch (error) {
    wrapDbError('updateServiceMetricsRows', error);
  }
}

export async function createClientLead(input: {
  name: string;
  email: string;
  phone: string;
  company: string;
  segment: string;
  serviceInterest: string;
  planType: string;
  message: string;
  userId?: number | null;
}): Promise<Lead> {
  try {
    await ensureSeeded();
    const inserted = await db
      .insert(clients)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        segment: input.segment,
        serviceInterest: input.serviceInterest,
        planType: input.planType,
        message: input.message,
        status: 'nuevo',
        notes: '',
        userId: input.userId ?? null,
      })
      .returning();
    return mapClientRow(inserted[0]);
  } catch (error) {
    wrapDbError('createClientLead', error);
  }
}

export async function listAllLeads(): Promise<Lead[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(clients).orderBy(desc(clients.createdAt), desc(clients.id));
    return rows.map(mapClientRow);
  } catch (error) {
    wrapDbError('listAllLeads', error);
  }
}

export async function listLeadsByEmail(email: string): Promise<Lead[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(clients)
      .where(eq(clients.email, email.trim().toLowerCase()))
      .orderBy(desc(clients.createdAt), desc(clients.id));
    return rows.map(mapClientRow);
  } catch (error) {
    wrapDbError('listLeadsByEmail', error);
  }
}

export async function updateLeadById(
  id: number,
  patch: { status?: LeadStatus; notes?: string },
): Promise<Lead | null> {
  try {
    const updateData: Partial<typeof clients.$inferInsert> = {};
    if (patch.status !== undefined) updateData.status = patch.status;
    if (patch.notes !== undefined) updateData.notes = patch.notes;
    if (Object.keys(updateData).length === 0) {
      const existing = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
      return existing[0] ? mapClientRow(existing[0]) : null;
    }
    const updated = await db
      .update(clients)
      .set(updateData)
      .where(eq(clients.id, id))
      .returning();
    return updated[0] ? mapClientRow(updated[0]) : null;
  } catch (error) {
    wrapDbError('updateLeadById', error);
  }
}

export async function deleteLeadById(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(clients).where(eq(clients.id, id)).returning({ id: clients.id });
    return deleted.length > 0;
  } catch (error) {
    wrapDbError('deleteLeadById', error);
  }
}

export async function listPosts(publishedOnly = false): Promise<BlogPost[]> {
  try {
    await ensureSeeded();
    const rows = publishedOnly
      ? await db.select().from(posts).where(eq(posts.published, true)).orderBy(desc(posts.id))
      : await db.select().from(posts).orderBy(desc(posts.id));
    return rows.map(mapPostRow);
  } catch (error) {
    wrapDbError('listPosts', error);
  }
}

export async function createBlogPostRow(input: {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  readTime: string;
  publishedAt: string;
  published: boolean;
  imageUrl?: string;
}): Promise<BlogPost> {
  try {
    const inserted = await db
      .insert(posts)
      .values({
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        category: input.category,
        author: input.author,
        readTime: input.readTime,
        publishedAt: input.publishedAt,
        published: input.published,
        imageUrl: input.imageUrl ?? null,
      })
      .returning();
    return mapPostRow(inserted[0]);
  } catch (error) {
    wrapDbError('createBlogPostRow', error);
  }
}

export async function updateBlogPostRow(
  id: number,
  patch: Partial<{
    title: string;
    excerpt: string;
    content: string;
    author: string;
    readTime: string;
    category: string;
    published: boolean;
  }>,
): Promise<BlogPost | null> {
  try {
    const updateData: Partial<typeof posts.$inferInsert> = {};
    if (patch.title) updateData.title = patch.title;
    if (patch.excerpt) updateData.excerpt = patch.excerpt;
    if (patch.content) updateData.content = patch.content;
    if (patch.author) updateData.author = patch.author;
    if (patch.readTime) updateData.readTime = patch.readTime;
    if (patch.category) updateData.category = patch.category;
    if (patch.published !== undefined) updateData.published = patch.published;

    if (Object.keys(updateData).length === 0) {
      const existing = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
      return existing[0] ? mapPostRow(existing[0]) : null;
    }

    const updated = await db
      .update(posts)
      .set(updateData)
      .where(eq(posts.id, id))
      .returning();
    return updated[0] ? mapPostRow(updated[0]) : null;
  } catch (error) {
    wrapDbError('updateBlogPostRow', error);
  }
}

export async function deleteBlogPostRow(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(posts).where(eq(posts.id, id)).returning({ id: posts.id });
    return deleted.length > 0;
  } catch (error) {
    wrapDbError('deleteBlogPostRow', error);
  }
}

export async function listCases(): Promise<PortfolioCase[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(cases).orderBy(desc(cases.id));
    return rows.map(mapCaseRow);
  } catch (error) {
    wrapDbError('listCases', error);
  }
}

export async function createCaseRow(input: {
  clientName: string;
  segment: string;
  city: string;
  service: string;
  headlineMetric: string;
  summary: string;
  challenge: string;
  solution: string;
  timeframe: string;
  imageUrl?: string;
  featured: boolean;
}): Promise<PortfolioCase> {
  try {
    const inserted = await db
      .insert(cases)
      .values({
        clientName: input.clientName,
        segment: input.segment,
        city: input.city,
        service: input.service,
        headlineMetric: input.headlineMetric,
        summary: input.summary,
        challenge: input.challenge,
        solution: input.solution,
        timeframe: input.timeframe,
        imageUrl: input.imageUrl ?? null,
        featured: input.featured,
      })
      .returning();
    return mapCaseRow(inserted[0]);
  } catch (error) {
    wrapDbError('createCaseRow', error);
  }
}

export async function deleteCaseRow(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(cases).where(eq(cases.id, id)).returning({ id: cases.id });
    return deleted.length > 0;
  } catch (error) {
    wrapDbError('deleteCaseRow', error);
  }
}

export async function upsertOrderRow(input: {
  checkoutId: string;
  packageId: string;
  packageName: string;
  customerEmail: string;
  customerName: string;
  amountCents: number;
  currency: string;
  status: PolarOrderRecord['status'];
  source: PolarOrderRecord['source'];
}): Promise<PolarOrderRecord> {
  try {
    await ensureSeeded();
    const now = new Date();
    const existing = await db
      .select()
      .from(orders)
      .where(eq(orders.checkoutId, input.checkoutId))
      .limit(1);

    const nextStatus =
      existing[0]?.status === 'paid' && input.status === 'pending' ? 'paid' : input.status;

    const upserted = await db
      .insert(orders)
      .values({
        checkoutId: input.checkoutId,
        packageId: input.packageId,
        packageName: input.packageName,
        customerEmail: input.customerEmail,
        customerName: input.customerName,
        amountCents: input.amountCents,
        currency: input.currency,
        status: nextStatus,
        source: input.source,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: orders.checkoutId,
        set: {
          status: nextStatus,
          amountCents: input.amountCents > 0 ? input.amountCents : existing[0]?.amountCents ?? 0,
          customerEmail: input.customerEmail || existing[0]?.customerEmail || '',
          customerName: input.customerName || existing[0]?.customerName || '',
          updatedAt: now,
        },
      })
      .returning();

    return mapOrderRow(upserted[0]);
  } catch (error) {
    wrapDbError('upsertOrderRow', error);
  }
}

export async function getOrderByCheckoutId(checkoutId: string): Promise<PolarOrderRecord | null> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(orders).where(eq(orders.checkoutId, checkoutId)).limit(1);
    return rows[0] ? mapOrderRow(rows[0]) : null;
  } catch (error) {
    wrapDbError('getOrderByCheckoutId', error);
  }
}

export async function listOrders(): Promise<PolarOrderRecord[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt), desc(orders.id));
    return rows.map(mapOrderRow);
  } catch (error) {
    wrapDbError('listOrders', error);
  }
}
