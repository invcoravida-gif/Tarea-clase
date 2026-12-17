import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AgencyAnalytics,
  AgencySettings,
  BlogPost,
  Lead,
  PolarOrderRecord,
  PortfolioCase,
  UserPublic,
  UserRole,
} from '../src/types.ts';

export interface StoredUser extends UserPublic {
  passwordHash: string;
}

export interface LumaDatabaseState {
  users: StoredUser[];
  leads: Lead[];
  posts: BlogPost[];
  cases: PortfolioCase[];
  orders: PolarOrderRecord[];
  analytics: AgencyAnalytics;
  settings: AgencySettings;
  chatInteractionsCount: number;
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', '.data')
  : path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'luma-store.json');

const INITIAL_STATE: LumaDatabaseState = {
  users: [],
  orders: [],
  leads: [
    {
      id: 'lead-demo-1',
      name: 'Camila Ferreira',
      email: 'camila@cafeserrano.example',
      phone: '+55 11 90000-0101',
      company: 'Café Serrano',
      segment: 'Alimentación',
      serviceInterest: 'Tráfico pago',
      planType: 'Fee mensual',
      message: 'Queremos aumentar los pedidos online en São Paulo capital durante el próximo trimestre.',
      status: 'en_contacto',
      notes: 'Reunión inicial agendada con Diego Santana para revisar inversión actual.',
      createdAt: '2026-12-09T14:20:00.000Z',
    },
    {
      id: 'lead-demo-2',
      name: 'Marcelo Azevedo',
      email: 'marcelo@clinicavida.example',
      phone: '+55 19 90000-0202',
      company: 'Clínica Vida Campinas',
      segment: 'Salud',
      serviceInterest: 'Branding',
      planType: 'Proyecto puntual',
      message: 'Buscamos renovar nuestra identidad visual y ordenar la comunicación en redes sociales.',
      status: 'propuesta',
      notes: 'Propuesta de sprint de branding + plan de 90 días enviada por Bianca Lopes.',
      createdAt: '2026-12-11T10:05:00.000Z',
    },
  ],
  posts: [
    {
      id: 'post-1',
      slug: 'plan-90-dias-ordenar-marketing-pyme',
      title: 'Cómo ordenamos el marketing de una pyme en los primeros 90 días',
      excerpt:
        'Sin promesas vacías ni reportes llenos de siglas: así pasamos de la reunión inicial a objetivos medibles en semanas.',
      content:
        'Cuando una pequeña o mediana empresa llega a Luma, casi siempre nos cuenta lo mismo: ya probó anuncios o publicó en redes sin saber qué funcionó de verdad. Por eso creamos nuestro ciclo de 90 días.\n\nEn la Semana 1 nos sentamos a entender tu negocio, tus márgenes y cómo mides el éxito. Al día 15 aprobamos un plan con máximo tres objetivos claros: preferimos avanzar con foco antes que prometer diez frentes imposibles.\n\nAl día 45 hacemos una conversación de mitad de camino para ajustar el rumbo antes de que tú tengas que pedirlo. Y al día 90 revisamos qué trajo ventas reales en dólares y acordamos el siguiente ciclo.',
      category: 'Estrategia',
      author: 'Lorennzo',
      readTime: '4 min de lectura',
      publishedAt: '2026-11-28',
      published: true,
      imageUrl: '/src/assets/images/blog_paid_traffic_1797267722139.jpg',
    },
    {
      id: 'post-2',
      slug: 'hablar-en-dolares-y-no-en-siglas',
      title: 'Cada dólar invertido en anuncios: cómo leer un reporte sin glosario',
      excerpt:
        'Si un cliente necesita diccionario para entender su reporte mensual, fallamos nosotros. Así explicamos los resultados.',
      content:
        'En muchas agencias te envían presentaciones de veinte diapositivas con términos como ROAS consolidado o CTR ponderado. En Luma creemos que la claridad es respeto por tu tiempo.\n\nNuestro reporte mensual cabe en una página y responde tres preguntas directas: qué hicimos, qué resultado concreto trajo en ventas o contactos calificados, y qué haremos el próximo mes.\n\nPor ejemplo, en lugar de decir que un indicador subió 4.0x, te decimos exactamente: cada dólar invertido en tráfico pago trajo US$ 4 en ventas. Con ese dato, puedes decidir con seguridad si duplicar la inversión en video o reforzar otro canal.',
      category: 'Tráfico pago',
      author: 'Diego Santana',
      readTime: '3 min de lectura',
      publishedAt: '2026-12-03',
      published: true,
      imageUrl: '/src/assets/images/hero_luma_studio_1797267720989.jpg',
    },
    {
      id: 'post-3',
      slug: 'redes-sociales-con-calidez-y-constancia',
      title: 'Redes sociales que generan confianza local en São Paulo y el interior',
      excerpt:
        'Publicar todos los días sin rumbo agota al equipo. Te mostramos cómo construir piezas cercanas que sí convierten.',
      content:
        'Las personas compran a negocios que entienden su realidad diaria. Para pymes de comercio, salud, educación o gastronomía en ciudades como Campinas, Sorocaba o Santos, mostrar al equipo real y responder dudas concretas vale más que seguir cada tendencia pasajera.\n\nEn Luma probamos formatos rápidos, medimos qué temas generan más conversaciones por WhatsApp y ajustamos cada mes sin esperar al plan perfecto.',
      category: 'Redes sociales',
      author: 'Bianca Lopes',
      readTime: '5 min de lectura',
      publishedAt: '2026-12-08',
      published: true,
      imageUrl: '/src/assets/images/about_luma_team_1797267721785.jpg',
    },
    {
      id: 'post-4',
      slug: 'identidad-visual-coherente-para-pymes',
      title: 'Por qué una identidad visual simple vende más que un diseño recargado',
      excerpt:
        'Colores definidos, tipografía legible y mensajes directos hacen que tus clientes te reconozcan en segundos.',
      content:
        'Una marca sólida no necesita decenas de estilos distintos. Cuando tus propuestas, empaques, redes y sitio web hablan el mismo idioma visual, transmites orden y confianza antes de que el cliente lea la primera frase.\n\nNuestro enfoque de branding traduce el propósito de tu empresa en reglas prácticas que tu equipo pueda usar todos los días sin complicaciones.',
      category: 'Branding',
      author: 'Bianca Lopes',
      readTime: '4 min de lectura',
      publishedAt: '2026-12-12',
      published: true,
    },
  ],
  cases: [
    {
      id: 'case-1',
      clientName: 'Artefato Café & Mercado',
      segment: 'Comercio minorista',
      city: 'São Paulo',
      service: 'Tráfico pago',
      headlineMetric: '+34 % en ingresos semestrales',
      summary:
        'Reestructuramos sus campañas locales de búsqueda y redes para impulsar pedidos recurrentes y suscripciones de café.',
      challenge:
        'Dependían únicamente del tráfico peatonal en su tienda física y los anuncios anteriores no mostraban retorno claro.',
      solution:
        'Campañas segmentadas por barrio en São Paulo, anuncios en video corto y seguimiento semanal del costo por pedido.',
      timeframe: '6 meses',
      imageUrl: '/src/assets/images/case_retail_campaign_1797267722924.jpg',
      featured: true,
    },
    {
      id: 'case-2',
      clientName: 'Studio Bliss Bienestar',
      segment: 'Salud y bienestar',
      city: 'Campinas',
      service: 'Branding',
      headlineMetric: 'US$ 4 en ventas por cada dólar invertido',
      summary:
        'Renovamos la identidad visual y la experiencia digital de reservas para una clínica integral en expansión.',
      challenge:
        'La comunicación visual era inconsistente y los pacientes nuevos no entendían con claridad la oferta de programas.',
      solution:
        'Sistema visual cálido y minimalista, guías de contenido mensual y embudo directo hacia agendamiento por WhatsApp.',
      timeframe: '90 días',
      imageUrl: '/src/assets/images/case_wellness_brand_1797267721482.jpg',
      featured: true,
    },
    {
      id: 'case-3',
      clientName: 'Instituto Horizonte',
      segment: 'Educación',
      city: 'Ribeirão Preto',
      service: 'Redes sociales',
      headlineMetric: '+62 % en consultas calificadas',
      summary:
        'Estrategia editorial y contenido en video protagonizado por docentes para la campaña de inscripciones anuales.',
      challenge:
        'Baja interacción orgánica y dificultad para diferenciar su propuesta educativa frente a competidores de mayor tamaño.',
      solution:
        'Calendario mensual enfocado en testimonios reales, dudas frecuentes de familias y pauta de refuerzo regional.',
      timeframe: '4 meses',
      imageUrl: '/src/assets/images/about_luma_team_1797267721785.jpg',
      featured: false,
    },
    {
      id: 'case-4',
      clientName: 'Vértice Inmobiliaria',
      segment: 'Inmobiliario',
      city: 'São José dos Campos',
      service: 'Contenido',
      headlineMetric: '2,8x más visitas agendadas',
      summary:
        'Guías locales de barrios, recorridos en video y páginas claras de captación para desarrollos residenciales.',
      challenge:
        'Llegaban muchos contactos curiosos pero pocos compradores listos para visitar las propiedades.',
      solution:
        'Contenido informativo transparente sobre financiamiento y ubicaciones, conectado con calificación rápida de prospectos.',
      timeframe: '5 meses',
      featured: false,
    },
  ],
  analytics: {
    periodLabel: '1.er semestre 2026',
    totalRevenueLabel: 'US$ 1,36 mi',
    paidTrafficGrowthLabel: '+34 %',
    churnRatePercent: 9,
    activeAccounts: 140,
    teamMembers: 40,
    serviceMetrics: [
      { id: 'srv-1', service: 'Tráfico pago', revenueUsdThousands: 503.8, variationPercent: 34, highlight: true },
      { id: 'srv-2', service: 'Redes sociales', revenueUsdThousands: 403.0, variationPercent: 8 },
      { id: 'srv-3', service: 'Contenido', revenueUsdThousands: 277.0, variationPercent: 5 },
      { id: 'srv-4', service: 'Branding', revenueUsdThousands: 176.2, variationPercent: -12 },
    ],
  },
  settings: {
    whatsappNumber: process.env.VITE_WHATSAPP_NUMBER?.trim() || '573106063653',
    contactEmail: 'contacto@lumamarketing.example',
    contactPhone: '+55 (11) 4000-0000',
    headquarters: 'São Paulo · Capital e interior (Campinas, Sorocaba, Ribeirão Preto, São José dos Campos, Santo André y Santos)',
    responseSla: 'Máximo 1 día hábil',
    polarCheckoutLinks: {
      'pkg-sprint-90':
        'https://sandbox-api.polar.sh/v1/checkout-links/polar_cl_qJLvl59quBcOaa8gOif6YlPfTLxPvntrMgg5D2XpYUp/redirect',
      'pkg-fee-continuo': '',
      'pkg-branding-puntual': '',
    },
  },
  chatInteractionsCount: 0,
};

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureLoaded(): Promise<LumaDatabaseState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LumaDatabaseState>;
    const savedLinks = parsed.settings?.polarCheckoutLinks;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : INITIAL_STATE.users,
      leads: Array.isArray(parsed.leads) ? parsed.leads : INITIAL_STATE.leads,
      posts: Array.isArray(parsed.posts) ? parsed.posts : INITIAL_STATE.posts,
      cases: Array.isArray(parsed.cases) ? parsed.cases : INITIAL_STATE.cases,
      orders: Array.isArray(parsed.orders) ? parsed.orders : INITIAL_STATE.orders,
      analytics: parsed.analytics ?? INITIAL_STATE.analytics,
      settings: {
        ...INITIAL_STATE.settings,
        ...(parsed.settings ?? {}),
        whatsappNumber:
          parsed.settings?.whatsappNumber?.trim() ||
          INITIAL_STATE.settings.whatsappNumber,
        polarCheckoutLinks: {
          'pkg-sprint-90':
            savedLinks?.['pkg-sprint-90'] ||
            INITIAL_STATE.settings.polarCheckoutLinks['pkg-sprint-90'],
          'pkg-fee-continuo': savedLinks?.['pkg-fee-continuo'] || '',
          'pkg-branding-puntual': savedLinks?.['pkg-branding-puntual'] || '',
        },
      },
      chatInteractionsCount:
        typeof parsed.chatInteractionsCount === 'number' ? parsed.chatInteractionsCount : 0,
    };
  } catch {
    await persistState(INITIAL_STATE);
    return structuredClone(INITIAL_STATE);
  }
}

async function persistState(state: LumaDatabaseState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempPath, DATA_FILE);
}

export async function readStore(): Promise<LumaDatabaseState> {
  return writeQueue.then(() => ensureLoaded());
}

export async function updateStore<T>(
  mutator: (draft: LumaDatabaseState) => Promise<T> | T,
): Promise<T> {
  const operation = writeQueue.then(async () => {
    const current = await ensureLoaded();
    const result = await mutator(current);
    await persistState(current);
    return result;
  });
  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export function toPublicUser(user: StoredUser): UserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    company: user.company,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function isValidRole(role: unknown): role is UserRole {
  return role === 'admin' || role === 'client';
}
