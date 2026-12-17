import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GeminiServiceError, generateLumaChatReply } from './server/gemini.ts';
import {
  createPolarCheckoutSession,
  fetchPolarCheckoutStatus,
  getPolarAccessToken,
  getPolarProductId,
  isPolarPackageId,
  LUMA_POLAR_PACKAGES,
  sanitizePolarCheckoutUrl,
  verifyPolarWebhookSignature,
} from './server/polar.ts';
import { isValidEmail, sanitizePlainText, sanitizeSafeImageUrl } from './server/security.ts';
import {
  createBlogPostRow,
  createCaseRow,
  createClientLead,
  deleteBlogPostRow,
  deleteCaseRow,
  deleteLeadById,
  getAgencySettingsRow,
  getAnalyticsData,
  getOrCreateUser,
  getOrderByCheckoutId,
  incrementChatCount,
  listAllLeads,
  listAllUsers,
  listCases,
  listLeadsByEmail,
  listOrders,
  listPosts,
  parsePositiveIntId,
  updateAgencySettingsRow,
  updateBlogPostRow,
  updateLeadById,
  updateServiceMetricsRows,
  updateUserProfileCompany,
  updateUserRoleById,
  upsertOrderRow,
} from './src/db/queries.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import type { ChatTurn, LeadStatus, PolarPackageId, UserPublic, UserRole } from './src/types.ts';

dotenv.config();

interface DbAuthRequest extends AuthRequest {
  dbUser?: UserPublic;
}

const VALID_LEAD_STATUSES: LeadStatus[] = ['nuevo', 'en_contacto', 'propuesta', 'cerrado'];
const VALID_CATEGORIES = ['Tráfico pago', 'Redes sociales', 'Contenido', 'Branding', 'Estrategia'] as const;
const VALID_SERVICES = ['Tráfico pago', 'Redes sociales', 'Contenido', 'Branding'] as const;

async function attachDbUser(req: DbAuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user?.uid) {
      res.status(401).json({ error: 'Sesión no válida.' });
      return;
    }
    const email = req.user.email ?? `${req.user.uid}@users.luma.local`;
    const displayName = typeof req.user.name === 'string' ? req.user.name : undefined;
    req.dbUser = await getOrCreateUser(req.user.uid, email, displayName);
    next();
  } catch (error) {
    console.error('Error syncing authenticated user:', error);
    res.status(500).json({ error: 'No pudimos verificar tu perfil en la base de datos.' });
  }
}

function requireAdminRole(req: DbAuthRequest, res: Response, next: NextFunction): void {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    res.status(403).json({ error: 'Esta sección requiere permisos de administrador.' });
    return;
  }
  next();
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Polar Webhook MUST receive raw body before express.json() parses it
  app.post(
    '/api/webhooks/polar',
    express.raw({ type: 'application/json', limit: '1mb' }),
    async (req: Request, res: Response) => {
      try {
        const webhookSecret = process.env.POLAR_WEBHOOK_SECRET?.trim();
        if (!webhookSecret) {
          res.status(503).json({ error: 'POLAR_WEBHOOK_SECRET no configurado en el servidor.' });
          return;
        }

        const rawBody = Buffer.isBuffer(req.body)
          ? req.body
          : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}));

        const valid = verifyPolarWebhookSignature(
          rawBody,
          {
            webhookId: req.header('webhook-id') ?? '',
            webhookTimestamp: req.header('webhook-timestamp') ?? '',
            webhookSignature: req.header('webhook-signature') ?? '',
          },
          webhookSecret,
        );

        if (!valid) {
          res.status(403).json({ error: 'Firma de webhook inválida.' });
          return;
        }

        const event = JSON.parse(rawBody.toString('utf8')) as {
          type?: string;
          data?: {
            id?: string;
            checkout_id?: string;
            amount?: number;
            total_amount?: number;
            currency?: string;
            customer?: { email?: string; name?: string };
            customer_email?: string;
            customer_name?: string;
            metadata?: Record<string, unknown>;
          };
        };

        const evtType = event.type ?? '';
        const d = event.data ?? {};
        const checkoutId = d.checkout_id || d.id || `evt-${Date.now()}`;

        if (
          evtType === 'order.paid' ||
          evtType === 'order.created' ||
          evtType === 'checkout.updated' ||
          evtType === 'subscription.active'
        ) {
          const isPaid = evtType === 'order.paid' || evtType === 'subscription.active';
          const pkgId =
            typeof d.metadata?.packageId === 'string' ? d.metadata.packageId : 'pkg-sprint-90';
          const pkgName =
            typeof d.metadata?.packageName === 'string'
              ? d.metadata.packageName
              : isPolarPackageId(pkgId)
                ? LUMA_POLAR_PACKAGES[pkgId].name
                : 'Plan Luma Marketing';

          const amount =
            typeof d.total_amount === 'number'
              ? d.total_amount
              : typeof d.amount === 'number'
                ? d.amount
                : 0;
          const email = d.customer?.email || d.customer_email || '';
          const name = d.customer?.name || d.customer_name || '';

          await upsertOrderRow({
            checkoutId,
            packageId: pkgId,
            packageName: pkgName,
            customerEmail: email,
            customerName: name,
            amountCents: amount,
            currency: (d.currency || 'USD').toUpperCase(),
            status: isPaid ? 'paid' : 'pending',
            source: 'webhook',
          });
        }

        res.status(202).json({ received: true });
      } catch (error) {
        console.error('Polar webhook error:', error);
        res.status(400).json({ error: 'No se pudo procesar el evento webhook.' });
      }
    },
  );

  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public content (published posts, cases, metrics, settings)
  app.get('/api/content', async (_req, res) => {
    try {
      const [publishedPosts, casesList, analyticsData, settingsRow] = await Promise.all([
        listPosts(true),
        listCases(),
        getAnalyticsData(),
        getAgencySettingsRow(),
      ]);

      const hasApiToken = Boolean(getPolarAccessToken());
      const links = settingsRow.settings.polarCheckoutLinks;
      const polarPackageReady: Record<PolarPackageId, boolean> = {
        'pkg-sprint-90':
          (hasApiToken && Boolean(getPolarProductId('pkg-sprint-90'))) ||
          Boolean(links['pkg-sprint-90']),
        'pkg-fee-continuo':
          (hasApiToken && Boolean(getPolarProductId('pkg-fee-continuo'))) ||
          Boolean(links['pkg-fee-continuo']),
        'pkg-branding-puntual':
          (hasApiToken && Boolean(getPolarProductId('pkg-branding-puntual'))) ||
          Boolean(links['pkg-branding-puntual']),
      };

      res.json({
        posts: publishedPosts,
        cases: casesList,
        analytics: analyticsData,
        settings: settingsRow.settings,
        polarPackageReady,
      });
    } catch (error) {
      console.error('Error loading public content:', error);
      res.status(500).json({ error: 'No pudimos cargar el contenido del sitio.' });
    }
  });

  // Create Polar Checkout URL (server-side API session OR configured public Checkout Link)
  app.post('/api/payments/polar/checkout', async (req, res) => {
    try {
      const packageId = req.body?.packageId;
      if (!isPolarPackageId(packageId)) {
        res.status(400).json({ error: 'Plan seleccionado no válido.' });
        return;
      }

      const customerName = sanitizePlainText(req.body?.customerName, 120);
      const rawEmail = sanitizePlainText(req.body?.customerEmail, 160).toLowerCase();
      const customerEmail = rawEmail && isValidEmail(rawEmail) ? rawEmail : '';

      const { settings } = await getAgencySettingsRow();
      const hasApiToken = Boolean(getPolarAccessToken());
      const productId = getPolarProductId(packageId);

      if (hasApiToken && productId) {
        const baseOrigin =
          process.env.APP_URL?.trim().replace(/\/+$/, '') ||
          `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
        const successUrl = `${baseOrigin}/?pago=exitoso&checkout_id={CHECKOUT_ID}`;

        const session = await createPolarCheckoutSession({
          packageId,
          customerEmail: customerEmail || undefined,
          customerName: customerName || undefined,
          successUrl,
        });

        await upsertOrderRow({
          checkoutId: session.checkoutId,
          packageId,
          packageName: LUMA_POLAR_PACKAGES[packageId].name,
          customerEmail,
          customerName,
          amountCents: session.amountCents,
          currency: session.currency,
          status: 'pending',
          source: 'api',
        });

        res.json({
          mode: 'api',
          checkoutId: session.checkoutId,
          checkoutUrl: session.checkoutUrl,
        });
        return;
      }

      const fallbackLink = sanitizePolarCheckoutUrl(settings.polarCheckoutLinks[packageId]);
      if (fallbackLink) {
        await upsertOrderRow({
          checkoutId: `lnk-${crypto.randomUUID().slice(0, 12)}`,
          packageId,
          packageName: LUMA_POLAR_PACKAGES[packageId].name,
          customerEmail,
          customerName,
          amountCents: 0,
          currency: 'USD',
          status: 'pending',
          source: 'link',
        });

        res.json({
          mode: 'link',
          checkoutUrl: fallbackLink,
        });
        return;
      }

      res.status(422).json({
        error:
          'Este plan aún no tiene un Checkout Link o Producto de Polar conectado. Configúralo en Panel Admin → Pagos Polar.',
      });
    } catch (error) {
      console.error('Polar checkout route error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'No pudimos iniciar el checkout en Polar.',
      });
    }
  });

  // Verify Polar Checkout return status
  app.get('/api/payments/polar/status', async (req, res) => {
    try {
      const checkoutId = sanitizePlainText(req.query?.checkout_id, 120);
      if (!checkoutId || !/^[a-zA-Z0-9_-]{8,120}$/.test(checkoutId)) {
        res.status(400).json({ error: 'Identificador de pago no válido.' });
        return;
      }

      const token = getPolarAccessToken();
      if (token) {
        const remote = await fetchPolarCheckoutStatus(checkoutId);
        const mappedStatus =
          remote.status === 'succeeded' || remote.status === 'confirmed'
            ? 'paid'
            : remote.status === 'failed' || remote.status === 'expired'
              ? 'failed'
              : 'pending';

        await upsertOrderRow({
          checkoutId,
          packageId: 'pkg-sprint-90',
          packageName: 'Plan Luma Marketing',
          customerEmail: remote.customerEmail ?? '',
          customerName: remote.customerName ?? '',
          amountCents: remote.amountCents,
          currency: remote.currency,
          status: mappedStatus,
          source: 'api',
        });

        res.json({
          status: mappedStatus,
          rawStatus: remote.status,
          amountCents: remote.amountCents,
          currency: remote.currency,
          customerEmail: remote.customerEmail,
        });
        return;
      }

      const localOrder = await getOrderByCheckoutId(checkoutId);
      if (localOrder) {
        res.json({
          status: localOrder.status,
          amountCents: localOrder.amountCents,
          currency: localOrder.currency,
          customerEmail: localOrder.customerEmail,
        });
        return;
      }

      res.json({ status: 'pending' });
    } catch (error) {
      console.error('Polar status verification error:', error);
      res.status(500).json({ error: 'No pudimos verificar el estado del pago.' });
    }
  });

  // Public contact / client diagnosis capture -> inserts directly into PostgreSQL `clients` table
  app.post('/api/leads', async (req, res) => {
    try {
      const name = sanitizePlainText(req.body?.name, 120);
      const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const phone = sanitizePlainText(req.body?.phone, 40);
      const company = sanitizePlainText(req.body?.company, 140) || 'Pyme independiente';
      const segment = sanitizePlainText(req.body?.segment, 80) || 'Servicios';
      const serviceInterest = sanitizePlainText(req.body?.serviceInterest, 80) || 'Tráfico pago';
      const planRaw = sanitizePlainText(req.body?.planType, 40);
      const planType =
        planRaw === 'Fee mensual' || planRaw === 'Proyecto puntual' ? planRaw : 'Por definir';
      const message = sanitizePlainText(req.body?.message, 2000);

      if (name.length < 2) {
        res.status(400).json({ error: 'Por favor escribe tu nombre completo.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
        return;
      }
      if (message.length < 10) {
        res.status(400).json({ error: 'Cuéntanos brevemente tu objetivo (mínimo 10 caracteres).' });
        return;
      }

      let linkedUserId: number | null = null;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.slice('Bearer '.length).trim();
        if (token) {
          try {
            const decoded = await adminAuth.verifyIdToken(token);
            const dbUser = await getOrCreateUser(
              decoded.uid,
              decoded.email ?? email,
              typeof decoded.name === 'string' ? decoded.name : name,
            );
            linkedUserId = Number(dbUser.id) || null;
          } catch {
            // Optional auth header; ignore if expired on public lead submit
          }
        }
      }

      const created = await createClientLead({
        name,
        email,
        phone,
        company,
        segment,
        serviceInterest,
        planType,
        message,
        userId: linkedUserId,
      });

      res.status(201).json({
        ok: true,
        id: created.id,
        message: 'Recibimos tu solicitud en nuestra base de clientes. Tu punto de contacto en Luma responderá en máximo 1 día hábil.',
      });
    } catch (error) {
      console.error('Error creating client lead:', error);
      res.status(500).json({ error: 'No pudimos guardar tu registro de cliente. Intenta de nuevo.' });
    }
  });

  // Gemini AI Chatbot endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const message = sanitizePlainText(req.body?.message, 1200);
      if (!message) {
        res.status(400).json({ error: 'Escribe una pregunta para iniciar la conversación.' });
        return;
      }

      const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
      const history: ChatTurn[] = rawHistory
        .slice(-8)
        .filter(
          (item: unknown): item is ChatTurn =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'model') &&
            typeof (item as ChatTurn).text === 'string',
        )
        .map((item: ChatTurn) => ({
          role: item.role,
          text: sanitizePlainText(item.text, 1200),
        }));

      const reply = await generateLumaChatReply(message, history);
      await incrementChatCount().catch((err) => console.warn('Chat counter update skipped:', err));

      res.json({ reply });
    } catch (error) {
      console.error('Gemini chat error:', error);
      if (error instanceof GeminiServiceError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      res.status(503).json({
        error: 'El asistente no pudo responder en este momento. Intenta nuevamente en unos segundos.',
      });
    }
  });

  // Current Firebase-authenticated user profile (synced atomically to PostgreSQL `users` table)
  app.get('/api/auth/me', requireAuth, attachDbUser, async (req: DbAuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const myLeads = await listLeadsByEmail(user.email);
      res.json({ user, myLeads });
    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({ error: 'No pudimos cargar tu perfil.' });
    }
  });

  // Update signed-in client's name/company in PostgreSQL
  app.patch('/api/auth/profile', requireAuth, attachDbUser, async (req: DbAuthRequest, res) => {
    try {
      const name = sanitizePlainText(req.body?.name, 100) || req.dbUser!.name;
      const company = sanitizePlainText(req.body?.company, 140) || req.dbUser!.company;
      const updated = await updateUserProfileCompany(req.user!.uid, name, company);
      res.json({ user: updated ?? req.dbUser! });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ error: 'No pudimos actualizar tu perfil.' });
    }
  });

  // Admin Overview
  app.get(
    '/api/admin/overview',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (_req, res) => {
      try {
        const [leadsList, postsList, casesList, usersList, ordersList, analyticsData, settingsRow] =
          await Promise.all([
            listAllLeads(),
            listPosts(false),
            listCases(),
            listAllUsers(),
            listOrders(),
            getAnalyticsData(),
            getAgencySettingsRow(),
          ]);

        res.json({
          leads: leadsList,
          posts: postsList,
          cases: casesList,
          users: usersList,
          orders: ordersList,
          analytics: analyticsData,
          settings: settingsRow.settings,
          polarServerStatus: {
            apiConfigured: Boolean(getPolarAccessToken()),
            webhookConfigured: Boolean(process.env.POLAR_WEBHOOK_SECRET?.trim()),
            serverMode:
              process.env.POLAR_SERVER?.trim().toLowerCase() === 'sandbox'
                ? 'sandbox'
                : 'production',
          },
          chatInteractionsCount: settingsRow.chatInteractionsCount,
        });
      } catch (error) {
        console.error('Admin overview error:', error);
        res.status(500).json({ error: 'Error cargando el panel administrativo.' });
      }
    },
  );

  // Update Lead
  app.patch(
    '/api/admin/leads/:id',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de cliente no válido.' });
          return;
        }
        const status = req.body?.status;
        const notes =
          typeof req.body?.notes === 'string' ? sanitizePlainText(req.body.notes, 800) : undefined;

        if (status !== undefined && !VALID_LEAD_STATUSES.includes(status)) {
          res.status(400).json({ error: 'Estado de contacto no válido.' });
          return;
        }

        const updated = await updateLeadById(idNum, { status, notes });
        if (!updated) {
          res.status(404).json({ error: 'Registro de cliente no encontrado.' });
          return;
        }
        res.json({ lead: updated });
      } catch (error) {
        console.error('Update lead error:', error);
        res.status(500).json({ error: 'No se pudo actualizar el contacto.' });
      }
    },
  );

  // Delete Lead
  app.delete(
    '/api/admin/leads/:id',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de cliente no válido.' });
          return;
        }
        const removed = await deleteLeadById(idNum);
        if (!removed) {
          res.status(404).json({ error: 'Registro de cliente no encontrado.' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete lead error:', error);
        res.status(500).json({ error: 'No se pudo eliminar el contacto.' });
      }
    },
  );

  // Create Blog Post
  app.post(
    '/api/admin/posts',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const title = sanitizePlainText(req.body?.title, 140);
        const excerpt = sanitizePlainText(req.body?.excerpt, 320);
        const content = sanitizePlainText(req.body?.content, 8000);
        const author = sanitizePlainText(req.body?.author, 80) || 'Equipo Luma';
        const readTime = sanitizePlainText(req.body?.readTime, 40) || '4 min de lectura';
        const published = Boolean(req.body?.published ?? true);
        const categoryRaw = sanitizePlainText(req.body?.category, 40);
        const category = VALID_CATEGORIES.includes(categoryRaw as (typeof VALID_CATEGORIES)[number])
          ? (categoryRaw as (typeof VALID_CATEGORIES)[number])
          : 'Estrategia';
        const imageUrl = sanitizeSafeImageUrl(req.body?.imageUrl);

        if (title.length < 5 || excerpt.length < 10 || content.length < 20) {
          res.status(400).json({ error: 'Completa título, resumen y contenido del artículo.' });
          return;
        }

        const slugBase = title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const post = await createBlogPostRow({
          slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
          title,
          excerpt,
          content,
          category,
          author,
          readTime,
          publishedAt: new Date().toISOString().slice(0, 10),
          published,
          imageUrl,
        });

        res.status(201).json({ post });
      } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'No se pudo publicar el artículo.' });
      }
    },
  );

  // Update Blog Post
  app.put(
    '/api/admin/posts/:id',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de artículo no válido.' });
          return;
        }
        const title = sanitizePlainText(req.body?.title, 140);
        const excerpt = sanitizePlainText(req.body?.excerpt, 320);
        const content = sanitizePlainText(req.body?.content, 8000);
        const author = sanitizePlainText(req.body?.author, 80);
        const readTime = sanitizePlainText(req.body?.readTime, 40);
        const categoryRaw = sanitizePlainText(req.body?.category, 40);
        const published = typeof req.body?.published === 'boolean' ? req.body.published : undefined;

        const updated = await updateBlogPostRow(idNum, {
          title: title || undefined,
          excerpt: excerpt || undefined,
          content: content || undefined,
          author: author || undefined,
          readTime: readTime || undefined,
          category: VALID_CATEGORIES.includes(categoryRaw as (typeof VALID_CATEGORIES)[number])
            ? categoryRaw
            : undefined,
          published,
        });

        if (!updated) {
          res.status(404).json({ error: 'Artículo no encontrado.' });
          return;
        }
        res.json({ post: updated });
      } catch (error) {
        console.error('Update post error:', error);
        res.status(500).json({ error: 'No se pudo actualizar el artículo.' });
      }
    },
  );

  // Delete Blog Post
  app.delete(
    '/api/admin/posts/:id',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de artículo no válido.' });
          return;
        }
        const removed = await deleteBlogPostRow(idNum);
        if (!removed) {
          res.status(404).json({ error: 'Artículo no encontrado.' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'No se pudo eliminar el artículo.' });
      }
    },
  );

  // Create Portfolio Case
  app.post(
    '/api/admin/cases',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const clientName = sanitizePlainText(req.body?.clientName, 120);
        const segment = sanitizePlainText(req.body?.segment, 80);
        const city = sanitizePlainText(req.body?.city, 80) || 'São Paulo';
        const serviceRaw = sanitizePlainText(req.body?.service, 40);
        const service = VALID_SERVICES.includes(serviceRaw as (typeof VALID_SERVICES)[number])
          ? (serviceRaw as (typeof VALID_SERVICES)[number])
          : 'Tráfico pago';
        const headlineMetric = sanitizePlainText(req.body?.headlineMetric, 80);
        const summary = sanitizePlainText(req.body?.summary, 400);
        const challenge = sanitizePlainText(req.body?.challenge, 500);
        const solution = sanitizePlainText(req.body?.solution, 500);
        const timeframe = sanitizePlainText(req.body?.timeframe, 50) || '90 días';
        const imageUrl = sanitizeSafeImageUrl(req.body?.imageUrl);

        if (clientName.length < 2 || headlineMetric.length < 3 || summary.length < 10) {
          res.status(400).json({ error: 'Completa el nombre del cliente, métrica lograda y resumen.' });
          return;
        }

        const created = await createCaseRow({
          clientName,
          segment: segment || 'Servicios',
          city,
          service,
          headlineMetric,
          summary,
          challenge: challenge || 'Ordenar la estrategia y medir resultados reales.',
          solution: solution || 'Plan de 90 días con seguimiento semanal y reporte claro.',
          timeframe,
          imageUrl,
          featured: Boolean(req.body?.featured ?? false),
        });

        res.status(201).json({ caseItem: created });
      } catch (error) {
        console.error('Create case error:', error);
        res.status(500).json({ error: 'No se pudo agregar el caso de éxito.' });
      }
    },
  );

  // Delete Portfolio Case
  app.delete(
    '/api/admin/cases/:id',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de caso no válido.' });
          return;
        }
        const removed = await deleteCaseRow(idNum);
        if (!removed) {
          res.status(404).json({ error: 'Caso no encontrado.' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete case error:', error);
        res.status(500).json({ error: 'No se pudo eliminar el caso.' });
      }
    },
  );

  // Update User Role
  app.patch(
    '/api/admin/users/:id/role',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req: DbAuthRequest, res) => {
      try {
        const idNum = parsePositiveIntId(req.params.id);
        if (!idNum) {
          res.status(400).json({ error: 'Identificador de usuario no válido.' });
          return;
        }
        const role = req.body?.role;
        if (role !== 'admin' && role !== 'client') {
          res.status(400).json({ error: 'Rol no válido.' });
          return;
        }
        if (String(idNum) === req.dbUser!.id && role !== 'admin') {
          res.status(400).json({ error: 'No puedes quitar tus propios permisos de administrador.' });
          return;
        }

        const updated = await updateUserRoleById(idNum, role as UserRole);
        if (!updated) {
          res.status(404).json({ error: 'Usuario no encontrado.' });
          return;
        }
        res.json({ user: updated });
      } catch (error) {
        console.error('Role update error:', error);
        res.status(500).json({ error: 'No se pudo actualizar el rol del usuario.' });
      }
    },
  );

  // Update Agency Settings
  app.put(
    '/api/admin/settings',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const whatsappNumber = sanitizePlainText(req.body?.whatsappNumber, 24).replace(/[^\d]/g, '');
        const contactEmail = sanitizePlainText(req.body?.contactEmail, 160);
        const contactPhone = sanitizePlainText(req.body?.contactPhone, 40);
        const incomingLinks = req.body?.polarCheckoutLinks;

        if (contactEmail && !isValidEmail(contactEmail)) {
          res.status(400).json({ error: 'Correo de contacto no válido.' });
          return;
        }

        const cleanedLinks: Partial<Record<PolarPackageId, string>> = {};
        if (incomingLinks && typeof incomingLinks === 'object') {
          for (const key of ['pkg-sprint-90', 'pkg-fee-continuo', 'pkg-branding-puntual'] as const) {
            const rawVal = (incomingLinks as Record<string, unknown>)[key];
            if (typeof rawVal === 'string') {
              if (rawVal.trim().length > 0) {
                const clean = sanitizePolarCheckoutUrl(rawVal);
                if (!clean) {
                  res.status(400).json({
                    error:
                      'Cada enlace de Polar debe ser una URL HTTPS válida de polar.sh (ej. https://buy.polar.sh/...).',
                  });
                  return;
                }
                cleanedLinks[key] = clean;
              } else {
                cleanedLinks[key] = '';
              }
            }
          }
        }

        const updated = await updateAgencySettingsRow({
          whatsappNumber: req.body?.whatsappNumber !== undefined ? whatsappNumber : undefined,
          contactEmail: contactEmail || undefined,
          contactPhone: contactPhone || undefined,
          polarCheckoutLinks: cleanedLinks,
        });

        res.json({ settings: updated });
      } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'No se pudo guardar la configuración.' });
      }
    },
  );

  // Update Monthly Service Metrics
  app.put(
    '/api/admin/metrics',
    requireAuth,
    attachDbUser,
    requireAdminRole,
    async (req, res) => {
      try {
        const incoming = req.body?.serviceMetrics;
        if (!Array.isArray(incoming) || incoming.length === 0) {
          res.status(400).json({ error: 'Envía métricas válidas por servicio.' });
          return;
        }
        const analyticsData = await updateServiceMetricsRows(incoming);
        res.json({ analytics: analyticsData });
      } catch (error) {
        console.error('Update metrics error:', error);
        res.status(500).json({ error: 'No se pudieron actualizar las métricas.' });
      }
    },
  );

  return app;
}

async function startServer(): Promise<void> {
  const app = createApiApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Luma Marketing server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
