import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GeminiServiceError, generateLumaChatReply } from './server/gemini.ts';
import {
  hashPassword,
  isValidEmail,
  safeCompareStrings,
  sanitizePlainText,
  sanitizeSafeImageUrl,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/security.ts';
import { isValidRole, readStore, toPublicUser, updateStore } from './server/store.ts';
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
import type { ChatTurn, LeadStatus, PolarPackageId } from './src/types.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  auth?: SessionPayload;
}

const VALID_LEAD_STATUSES: LeadStatus[] = ['nuevo', 'en_contacto', 'propuesta', 'cerrado'];
const VALID_CATEGORIES = ['Tráfico pago', 'Redes sociales', 'Contenido', 'Branding', 'Estrategia'] as const;
const VALID_SERVICES = ['Tráfico pago', 'Redes sociales', 'Contenido', 'Branding'] as const;

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Debes iniciar sesión para continuar.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'admin') {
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

          await updateStore((draft) => {
            const existing = draft.orders.find((o) => o.checkoutId === checkoutId);
            const nowIso = new Date().toISOString();
            const amount =
              typeof d.total_amount === 'number'
                ? d.total_amount
                : typeof d.amount === 'number'
                  ? d.amount
                  : (existing?.amountCents ?? 0);
            const email = d.customer?.email || d.customer_email || existing?.customerEmail || '';
            const name = d.customer?.name || d.customer_name || existing?.customerName || '';

            if (existing) {
              if (isPaid) existing.status = 'paid';
              if (amount > 0) existing.amountCents = amount;
              if (email) existing.customerEmail = email;
              if (name) existing.customerName = name;
              existing.updatedAt = nowIso;
            } else {
              draft.orders.unshift({
                id: `ord-${crypto.randomUUID()}`,
                checkoutId,
                packageId: pkgId,
                packageName: pkgName,
                customerEmail: email,
                customerName: name,
                amountCents: amount,
                currency: (d.currency || 'USD').toUpperCase(),
                status: isPaid ? 'paid' : 'pending',
                source: 'webhook',
                createdAt: nowIso,
                updatedAt: nowIso,
              });
            }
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

  // Public content (only published posts & safe agency info)
  app.get('/api/content', async (_req, res) => {
    try {
      const store = await readStore();
      const hasApiToken = Boolean(getPolarAccessToken());
      const links = store.settings.polarCheckoutLinks;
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
        posts: store.posts.filter((p) => p.published),
        cases: store.cases,
        analytics: store.analytics,
        settings: store.settings,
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

      const store = await readStore();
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

        const nowIso = new Date().toISOString();
        await updateStore((draft) => {
          draft.orders.unshift({
            id: `ord-${crypto.randomUUID()}`,
            checkoutId: session.checkoutId,
            packageId,
            packageName: LUMA_POLAR_PACKAGES[packageId].name,
            customerEmail,
            customerName,
            amountCents: session.amountCents,
            currency: session.currency,
            status: 'pending',
            source: 'api',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        });

        res.json({
          mode: 'api',
          checkoutId: session.checkoutId,
          checkoutUrl: session.checkoutUrl,
        });
        return;
      }

      const fallbackLink = sanitizePolarCheckoutUrl(store.settings.polarCheckoutLinks[packageId]);
      if (fallbackLink) {
        const nowIso = new Date().toISOString();
        await updateStore((draft) => {
          draft.orders.unshift({
            id: `ord-${crypto.randomUUID()}`,
            checkoutId: `lnk-${crypto.randomUUID().slice(0, 12)}`,
            packageId,
            packageName: LUMA_POLAR_PACKAGES[packageId].name,
            customerEmail,
            customerName,
            amountCents: 0,
            currency: 'USD',
            status: 'pending',
            source: 'link',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        });

        res.json({
          mode: 'link',
          checkoutUrl: fallbackLink,
        });
        return;
      }

      res.status(422).json({
        error:
          'Este plan aún no tiene un Checkout Link o Producto de Polar conectado. Configúralo en Panel Admin → Pagos Polar o agrega POLAR_ACCESS_TOKEN y el ID del producto en Secrets.',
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

        await updateStore((draft) => {
          const existing = draft.orders.find((o) => o.checkoutId === checkoutId);
          if (existing) {
            existing.status = mappedStatus;
            if (remote.amountCents > 0) existing.amountCents = remote.amountCents;
            if (remote.customerEmail) existing.customerEmail = remote.customerEmail;
            if (remote.customerName) existing.customerName = remote.customerName;
            existing.updatedAt = new Date().toISOString();
          }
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

      const store = await readStore();
      const localOrder = store.orders.find((o) => o.checkoutId === checkoutId);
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

  // Public contact lead capture
  app.post('/api/leads', async (req, res) => {
    try {
      const name = sanitizePlainText(req.body?.name, 120);
      const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const phone = sanitizePlainText(req.body?.phone, 40);
      const company = sanitizePlainText(req.body?.company, 140);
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

      const newLead = await updateStore((draft) => {
        const created = {
          id: `lead-${crypto.randomUUID()}`,
          name,
          email,
          phone,
          company: company || 'Pyme independiente',
          segment,
          serviceInterest,
          planType: planType as 'Fee mensual' | 'Proyecto puntual' | 'Por definir',
          message,
          status: 'nuevo' as LeadStatus,
          notes: '',
          createdAt: new Date().toISOString(),
        };
        draft.leads.unshift(created);
        return created;
      });

      res.status(201).json({
        ok: true,
        id: newLead.id,
        message: 'Recibimos tu solicitud. Tu punto de contacto en Luma responderá en máximo 1 día hábil.',
      });
    } catch (error) {
      console.error('Error creating lead:', error);
      res.status(500).json({ error: 'No pudimos guardar tu mensaje. Intenta de nuevo.' });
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

      await updateStore((draft) => {
        draft.chatInteractionsCount += 1;
      });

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

  // Auth status for first-run Admin bootstrap
  app.get('/api/auth/admin-status', async (_req, res) => {
    try {
      const store = await readStore();
      const hasAdmin = store.users.some((u) => u.role === 'admin');
      const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
      res.json({
        needsInitialSetup: !hasAdmin && !envConfigured,
        envConfigured,
        hasAdmin,
      });
    } catch (error) {
      console.error('Admin status error:', error);
      res.status(500).json({ error: 'Error verificando configuración de acceso.' });
    }
  });

  // First-run Admin bootstrap (only allowed if no admin exists and ADMIN_PASSCODE is unset)
  app.post('/api/auth/admin-bootstrap', async (req, res) => {
    try {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        res.status(403).json({
          error: 'El acceso administrador ya está protegido por la clave configurada en el entorno.',
        });
        return;
      }

      const name = sanitizePlainText(req.body?.name, 100);
      const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Ingresa tu nombre completo.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'La contraseña de administrador debe tener al menos 8 caracteres.' });
        return;
      }

      const passwordHash = await hashPassword(password);

      const created = await updateStore((draft) => {
        if (draft.users.some((u) => u.role === 'admin')) {
          return null;
        }
        const existingIndex = draft.users.findIndex((u) => u.email === email);
        if (existingIndex >= 0) {
          draft.users[existingIndex] = {
            ...draft.users[existingIndex],
            name,
            role: 'admin',
            passwordHash,
          };
          return draft.users[existingIndex];
        }
        const newAdmin = {
          id: `usr-${crypto.randomUUID()}`,
          name,
          email,
          company: 'Luma Marketing',
          role: 'admin' as const,
          passwordHash,
          createdAt: new Date().toISOString(),
        };
        draft.users.push(newAdmin);
        return newAdmin;
      });

      if (!created) {
        res.status(409).json({
          error: 'Ya existe una cuenta de administrador configurada. Inicia sesión con tus credenciales.',
        });
        return;
      }

      const token = signSessionToken({
        sub: created.id,
        email: created.email,
        role: created.role,
      });

      res.status(201).json({
        token,
        user: toPublicUser(created),
      });
    } catch (error) {
      console.error('Admin bootstrap error:', error);
      res.status(500).json({ error: 'No se pudo completar la configuración inicial de administrador.' });
    }
  });

  // Public registration (always creates 'client' role)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const name = sanitizePlainText(req.body?.name, 100);
      const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const company = sanitizePlainText(req.body?.company, 140) || 'Pyme aliada';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Ingresa tu nombre completo.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
        return;
      }

      const passwordHash = await hashPassword(password);

      const result = await updateStore((draft) => {
        if (draft.users.some((u) => u.email === email)) {
          return { conflict: true as const };
        }
        const user = {
          id: `usr-${crypto.randomUUID()}`,
          name,
          email,
          company,
          role: 'client' as const,
          passwordHash,
          createdAt: new Date().toISOString(),
        };
        draft.users.push(user);
        return { conflict: false as const, user };
      });

      if (result.conflict) {
        res.status(409).json({ error: 'Ya existe una cuenta registrada con este correo.' });
        return;
      }

      const token = signSessionToken({
        sub: result.user.id,
        email: result.user.email,
        role: result.user.role,
      });

      res.status(201).json({
        token,
        user: toPublicUser(result.user),
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'No se pudo crear la cuenta. Intenta de nuevo.' });
    }
  });

  // Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: 'Ingresa tu correo y contraseña.' });
        return;
      }

      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode && safeCompareStrings(password, envPasscode)) {
        const adminUser = await updateStore(async (draft) => {
          const existing = draft.users.find((u) => u.email === email);
          if (existing) {
            if (existing.role !== 'admin') {
              existing.role = 'admin';
            }
            return existing;
          }
          const created = {
            id: `usr-${crypto.randomUUID()}`,
            name: 'Equipo Luma',
            email,
            company: 'Luma Marketing',
            role: 'admin' as const,
            passwordHash: await hashPassword(envPasscode),
            createdAt: new Date().toISOString(),
          };
          draft.users.push(created);
          return created;
        });

        const token = signSessionToken({
          sub: adminUser.id,
          email: adminUser.email,
          role: 'admin',
        });
        res.json({ token, user: toPublicUser(adminUser) });
        return;
      }

      const store = await readStore();
      const user = store.users.find((u) => u.email === email);
      if (!user) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }

      const token = signSessionToken({
        sub: user.id,
        email: user.email,
        role: user.role,
      });

      res.json({ token, user: toPublicUser(user) });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Error al iniciar sesión.' });
    }
  });

  // Current user profile + their own inquiries
  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const store = await readStore();
      const user = store.users.find((u) => u.id === req.auth!.sub);
      if (!user) {
        res.status(404).json({ error: 'Usuario no encontrado.' });
        return;
      }
      const myLeads = store.leads.filter((l) => l.email.toLowerCase() === user.email.toLowerCase());
      res.json({
        user: toPublicUser(user),
        myLeads,
      });
    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({ error: 'No pudimos cargar tu perfil.' });
    }
  });

  // Admin Overview
  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const store = await readStore();
      res.json({
        leads: store.leads,
        posts: store.posts,
        cases: store.cases,
        users: store.users.map(toPublicUser),
        orders: store.orders,
        analytics: store.analytics,
        settings: store.settings,
        polarServerStatus: {
          apiConfigured: Boolean(getPolarAccessToken()),
          webhookConfigured: Boolean(process.env.POLAR_WEBHOOK_SECRET?.trim()),
          serverMode: process.env.POLAR_SERVER?.trim().toLowerCase() === 'sandbox' ? 'sandbox' : 'production',
        },
        chatInteractionsCount: store.chatInteractionsCount,
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Error cargando el panel administrativo.' });
    }
  });

  // Update Lead
  app.patch('/api/admin/leads/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const status = req.body?.status;
      const notes = typeof req.body?.notes === 'string' ? sanitizePlainText(req.body.notes, 800) : undefined;

      if (status !== undefined && !VALID_LEAD_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Estado de contacto no válido.' });
        return;
      }

      const updated = await updateStore((draft) => {
        const target = draft.leads.find((l) => l.id === id);
        if (!target) return null;
        if (status !== undefined) target.status = status;
        if (notes !== undefined) target.notes = notes;
        return target;
      });

      if (!updated) {
        res.status(404).json({ error: 'Lead no encontrado.' });
        return;
      }
      res.json({ lead: updated });
    } catch (error) {
      console.error('Update lead error:', error);
      res.status(500).json({ error: 'No se pudo actualizar el contacto.' });
    }
  });

  // Delete Lead
  app.delete('/api/admin/leads/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const removed = await updateStore((draft) => {
        const before = draft.leads.length;
        draft.leads = draft.leads.filter((l) => l.id !== id);
        return draft.leads.length < before;
      });
      if (!removed) {
        res.status(404).json({ error: 'Lead no encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete lead error:', error);
      res.status(500).json({ error: 'No se pudo eliminar el contacto.' });
    }
  });

  // Create Blog Post
  app.post('/api/admin/posts', requireAuth, requireAdmin, async (req, res) => {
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

      const post = await updateStore((draft) => {
        const created = {
          id: `post-${crypto.randomUUID()}`,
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
        };
        draft.posts.unshift(created);
        return created;
      });

      res.status(201).json({ post });
    } catch (error) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'No se pudo publicar el artículo.' });
    }
  });

  // Update Blog Post
  app.put('/api/admin/posts/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const title = sanitizePlainText(req.body?.title, 140);
      const excerpt = sanitizePlainText(req.body?.excerpt, 320);
      const content = sanitizePlainText(req.body?.content, 8000);
      const author = sanitizePlainText(req.body?.author, 80);
      const readTime = sanitizePlainText(req.body?.readTime, 40);
      const categoryRaw = sanitizePlainText(req.body?.category, 40);
      const published = typeof req.body?.published === 'boolean' ? req.body.published : undefined;

      const updated = await updateStore((draft) => {
        const target = draft.posts.find((p) => p.id === id);
        if (!target) return null;
        if (title) target.title = title;
        if (excerpt) target.excerpt = excerpt;
        if (content) target.content = content;
        if (author) target.author = author;
        if (readTime) target.readTime = readTime;
        if (VALID_CATEGORIES.includes(categoryRaw as (typeof VALID_CATEGORIES)[number])) {
          target.category = categoryRaw as (typeof VALID_CATEGORIES)[number];
        }
        if (published !== undefined) target.published = published;
        return target;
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
  });

  // Delete Blog Post
  app.delete('/api/admin/posts/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const removed = await updateStore((draft) => {
        const before = draft.posts.length;
        draft.posts = draft.posts.filter((p) => p.id !== id);
        return draft.posts.length < before;
      });
      if (!removed) {
        res.status(404).json({ error: 'Artículo no encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete post error:', error);
      res.status(500).json({ error: 'No se pudo eliminar el artículo.' });
    }
  });

  // Create Portfolio Case
  app.post('/api/admin/cases', requireAuth, requireAdmin, async (req, res) => {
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

      const created = await updateStore((draft) => {
        const item = {
          id: `case-${crypto.randomUUID()}`,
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
        };
        draft.cases.unshift(item);
        return item;
      });

      res.status(201).json({ caseItem: created });
    } catch (error) {
      console.error('Create case error:', error);
      res.status(500).json({ error: 'No se pudo agregar el caso de éxito.' });
    }
  });

  // Delete Portfolio Case
  app.delete('/api/admin/cases/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const removed = await updateStore((draft) => {
        const before = draft.cases.length;
        draft.cases = draft.cases.filter((c) => c.id !== id);
        return draft.cases.length < before;
      });
      if (!removed) {
        res.status(404).json({ error: 'Caso no encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete case error:', error);
      res.status(500).json({ error: 'No se pudo eliminar el caso.' });
    }
  });

  // Update User Role
  app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const role = req.body?.role;
      if (!isValidRole(role)) {
        res.status(400).json({ error: 'Rol no válido.' });
        return;
      }
      if (id === req.auth!.sub && role !== 'admin') {
        res.status(400).json({ error: 'No puedes quitar tus propios permisos de administrador.' });
        return;
      }

      const updated = await updateStore((draft) => {
        const user = draft.users.find((u) => u.id === id);
        if (!user) return null;
        user.role = role;
        return toPublicUser(user);
      });

      if (!updated) {
        res.status(404).json({ error: 'Usuario no encontrado.' });
        return;
      }
      res.json({ user: updated });
    } catch (error) {
      console.error('Role update error:', error);
      res.status(500).json({ error: 'No se pudo actualizar el rol del usuario.' });
    }
  });

  // Update Agency Settings (WhatsApp, contact details, public Polar Checkout Links)
  app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
    try {
      const whatsappNumber = sanitizePlainText(req.body?.whatsappNumber, 24).replace(/[^\d]/g, '');
      const contactEmail = sanitizePlainText(req.body?.contactEmail, 160);
      const contactPhone = sanitizePlainText(req.body?.contactPhone, 40);
      const incomingLinks = req.body?.polarCheckoutLinks;

      if (contactEmail && !isValidEmail(contactEmail)) {
        res.status(400).json({ error: 'Correo de contacto no válido.' });
        return;
      }

      if (incomingLinks && typeof incomingLinks === 'object') {
        for (const key of ['pkg-sprint-90', 'pkg-fee-continuo', 'pkg-branding-puntual'] as const) {
          const rawVal = (incomingLinks as Record<string, unknown>)[key];
          if (typeof rawVal === 'string' && rawVal.trim().length > 0) {
            const clean = sanitizePolarCheckoutUrl(rawVal);
            if (!clean) {
              res.status(400).json({
                error:
                  'Cada enlace de Polar debe ser una URL HTTPS válida de polar.sh (ej. https://buy.polar.sh/...).',
              });
              return;
            }
          }
        }
      }

      const updated = await updateStore((draft) => {
        if (req.body?.whatsappNumber !== undefined) draft.settings.whatsappNumber = whatsappNumber;
        if (contactEmail) draft.settings.contactEmail = contactEmail;
        if (contactPhone) draft.settings.contactPhone = contactPhone;
        if (incomingLinks && typeof incomingLinks === 'object') {
          for (const key of ['pkg-sprint-90', 'pkg-fee-continuo', 'pkg-branding-puntual'] as const) {
            const rawVal = (incomingLinks as Record<string, unknown>)[key];
            if (typeof rawVal === 'string') {
              draft.settings.polarCheckoutLinks[key] = sanitizePolarCheckoutUrl(rawVal);
            }
          }
        }
        return draft.settings;
      });

      res.json({ settings: updated });
    } catch (error) {
      console.error('Update settings error:', error);
      res.status(500).json({ error: 'No se pudo guardar la configuración.' });
    }
  });

  // Update Monthly Service Metrics
  app.put('/api/admin/metrics', requireAuth, requireAdmin, async (req, res) => {
    try {
      const incoming = req.body?.serviceMetrics;
      if (!Array.isArray(incoming) || incoming.length === 0) {
        res.status(400).json({ error: 'Envía métricas válidas por servicio.' });
        return;
      }

      const updated = await updateStore((draft) => {
        for (const item of incoming) {
          const target = draft.analytics.serviceMetrics.find((m) => m.id === item.id);
          if (target) {
            const rev = Number(item.revenueUsdThousands);
            const varPct = Number(item.variationPercent);
            if (!Number.isNaN(rev) && rev >= 0) target.revenueUsdThousands = Math.round(rev * 10) / 10;
            if (!Number.isNaN(varPct)) target.variationPercent = Math.round(varPct);
          }
        }
        const totalThousands = draft.analytics.serviceMetrics.reduce(
          (sum, m) => sum + m.revenueUsdThousands,
          0,
        );
        draft.analytics.totalRevenueLabel = `US$ ${(totalThousands / 1000).toFixed(2).replace('.', ',')} mi`;
        return draft.analytics;
      });

      res.json({ analytics: updated });
    } catch (error) {
      console.error('Update metrics error:', error);
      res.status(500).json({ error: 'No se pudieron actualizar las métricas.' });
    }
  });

  return app;
}

async function startServer(): Promise<void> {
  const app = createApiApp();

  // Dev vs Production frontend serving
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
