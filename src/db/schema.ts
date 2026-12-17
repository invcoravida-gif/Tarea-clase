import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  company: text('company').notNull().default('Pyme aliada'),
  role: text('role').notNull().default('client'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clients = pgTable('clients', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  company: text('company').notNull().default('Pyme independiente'),
  segment: text('segment').notNull().default('Servicios'),
  serviceInterest: text('service_interest').notNull().default('Tráfico pago'),
  planType: text('plan_type').notNull().default('Fee mensual'),
  message: text('message').notNull(),
  status: text('status').notNull().default('nuevo'),
  notes: text('notes').notNull().default(''),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  checkoutId: text('checkout_id').notNull().unique(),
  packageId: text('package_id').notNull(),
  packageName: text('package_name').notNull(),
  customerEmail: text('customer_email').notNull().default(''),
  customerName: text('customer_name').notNull().default(''),
  amountCents: integer('amount_cents').notNull().default(0),
  currency: text('currency').notNull().default('USD'),
  status: text('status').notNull().default('pending'),
  source: text('source').notNull().default('link'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  content: text('content').notNull(),
  category: text('category').notNull().default('Estrategia'),
  author: text('author').notNull().default('Equipo Luma'),
  readTime: text('read_time').notNull().default('4 min de lectura'),
  publishedAt: text('published_at').notNull(),
  published: boolean('published').notNull().default(true),
  imageUrl: text('image_url'),
});

export const cases = pgTable('cases', {
  id: serial('id').primaryKey(),
  clientName: text('client_name').notNull(),
  segment: text('segment').notNull(),
  city: text('city').notNull(),
  service: text('service').notNull(),
  headlineMetric: text('headline_metric').notNull(),
  summary: text('summary').notNull(),
  challenge: text('challenge').notNull().default(''),
  solution: text('solution').notNull().default(''),
  timeframe: text('timeframe').notNull().default('90 días'),
  imageUrl: text('image_url'),
  featured: boolean('featured').notNull().default(false),
});

export const agencySettings = pgTable('agency_settings', {
  id: integer('id').primaryKey(),
  whatsappNumber: text('whatsapp_number').notNull().default('573106063653'),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone').notNull(),
  headquarters: text('headquarters').notNull(),
  responseSla: text('response_sla').notNull(),
  polarLinkSprint90: text('polar_link_sprint90').notNull().default(''),
  polarLinkFeeContinuo: text('polar_link_fee_continuo').notNull().default(''),
  polarLinkBrandingPuntual: text('polar_link_branding_puntual').notNull().default(''),
  chatInteractionsCount: integer('chat_interactions_count').notNull().default(0),
});

export const serviceMetrics = pgTable('service_metrics', {
  id: serial('id').primaryKey(),
  metricKey: text('metric_key').notNull().unique(),
  service: text('service').notNull(),
  revenueUsdThousands: doublePrecision('revenue_usd_thousands').notNull(),
  variationPercent: integer('variation_percent').notNull(),
  highlight: boolean('highlight').notNull().default(false),
});

export const usersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
}));

export const clientsRelations = relations(clients, ({ one }) => ({
  user: one(users, {
    fields: [clients.userId],
    references: [users.id],
  }),
}));
