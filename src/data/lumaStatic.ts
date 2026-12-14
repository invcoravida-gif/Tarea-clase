export interface TeamLeader {
  name: string;
  role: string;
  focus: string;
}

export interface Milestone90 {
  day: string;
  title: string;
  description: string;
}

export interface ValueItem {
  number: string;
  title: string;
  description: string;
}

export interface ServiceOffering {
  number: string;
  id: 'Tráfico pago' | 'Redes sociales' | 'Contenido' | 'Branding';
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  featured?: boolean;
}

export interface PlanPackage {
  id: string;
  audience: string;
  name: string;
  modality: 'Fee mensual' | 'Proyecto puntual';
  cadence: string;
  summary: string;
  includes: string[];
  recommendedService: string;
  highlighted?: boolean;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  city: string;
  outcome: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HERO_STUDIO_IMAGE = '/src/assets/images/hero_luma_studio_1797267720989.jpg';
export const ABOUT_TEAM_IMAGE = '/src/assets/images/about_luma_team_1797267721785.jpg';

export const LUMA_VALUES: ValueItem[] = [
  {
    number: '01',
    title: 'Creatividad',
    description:
      'Buscamos la idea que tiene sentido para tu negocio, no la fórmula lista. Resolvemos problemas comerciales de formas que nadie había probado.',
  },
  {
    number: '02',
    title: 'Dinamismo',
    description:
      'Respondemos rápido, probamos, medimos y ajustamos. Preferimos mejorar algo que ya está publicado antes que esperar un plan eterno.',
  },
  {
    number: '03',
    title: 'Claridad',
    description:
      'Hablamos tu idioma. Todo reporte o reunión deja claro qué hicimos, cuánto retornó y cuál es el siguiente paso, sin glosarios.',
  },
  {
    number: '04',
    title: 'Calidez',
    description:
      'Escuchamos antes de responder y cuidamos a quien trabaja con nosotros. Cada cuenta, grande o pequeña, se atiende como prioridad.',
  },
];

export const METHODOLOGY_90_DAYS: Milestone90[] = [
  {
    day: 'Semana 1',
    title: 'Reunión de inicio y diagnóstico',
    description:
      'Nos sentamos a entender tu operación, tus márgenes, tus metas comerciales y cómo mides el éxito real.',
  },
  {
    day: 'Día 15',
    title: 'Plan de 90 días aprobado',
    description:
      'Definimos un plan enfocado con máximo tres objetivos claros para evitar dispersión y avanzar desde el primer mes.',
  },
  {
    day: 'Día 45',
    title: 'Conversación de mitad de camino',
    description:
      'Revisamos datos reales antes de que tú lo pidas para ajustar creatividad, inversión y mensajes a tiempo.',
  },
  {
    day: 'Día 90',
    title: 'Revisión de ciclo y próximos pasos',
    description:
      'Evaluamos qué trajo retorno en ventas y acordamos el siguiente ciclo trimestral con quienes toman las decisiones.',
  },
];

export const LEADERSHIP_TEAM: TeamLeader[] = [
  {
    name: 'Lorennzo',
    role: 'CEO y socio fundador',
    focus: 'Estrategia, nuevos negocios y grandes cuentas',
  },
  {
    name: 'Rafael Mendes',
    role: 'Operaciones y Atención',
    focus: 'Plazos, calidad de las entregas y relación con clientes',
  },
  {
    name: 'Bianca Lopes',
    role: 'Creatividad',
    focus: 'Redes sociales, contenido, dirección de arte y branding',
  },
  {
    name: 'Diego Santana',
    role: 'Performance',
    focus: 'Tráfico pago, datos y reportes de resultados',
  },
  {
    name: 'Letícia Faria',
    role: 'Finanzas y Personas',
    focus: 'Finanzas, contratos, contrataciones y bienestar del equipo',
  },
];

export const LUMA_SERVICES: ServiceOffering[] = [
  {
    number: '01',
    id: 'Tráfico pago',
    title: 'Tráfico pago orientado a ventas',
    subtitle: 'Google Ads, Meta Ads y campañas locales medibles',
    description:
      'Invertimos tu presupuesto donde realmente convierte. Te mostramos cuánto volvió en ventas por cada dólar invertido, sin esconderte detrás de siglas.',
    deliverables: [
      'Campañas de búsqueda y video enfocadas en demanda real',
      'Optimización semanal por costo por contacto y venta',
      'Reporte mensual de una página con cifras en dólares',
    ],
    featured: true,
  },
  {
    number: '02',
    id: 'Redes sociales',
    title: 'Redes sociales con voz cercana',
    subtitle: 'Presencia constante, comunidad y atención local',
    description:
      'Construimos canales activos que reflejan la calidez de tu equipo y convierten seguidores de tu ciudad en conversaciones reales.',
    deliverables: [
      'Calendario editorial mensual alineado a temporadas comerciales',
      'Piezas gráficas, carruseles y guiones cortos de video',
      'Lectura mensual de formatos con mejor respuesta',
    ],
  },
  {
    number: '03',
    id: 'Contenido',
    title: 'Contenido estratégico que educa y vende',
    subtitle: 'Artículos, guías, landing pages y video',
    description:
      'Respondemos las dudas reales de tus clientes antes de que hablen con ventas para acelerar decisiones y mejorar la calidad de cada consulta.',
    deliverables: [
      'Páginas de captación claras y orientadas a conversión',
      'Artículos SEO y guías prácticas para tu segmento',
      'Material comercial para apoyar a tu equipo de ventas',
    ],
  },
  {
    number: '04',
    id: 'Branding',
    title: 'Branding claro y consistente',
    subtitle: 'Identidad visual, tono de voz y sistemas aplicables',
    description:
      'Diseñamos marcas modernas y minimalistas que funcionan igual de bien en un anuncio digital, una propuesta comercial o tu local físico.',
    deliverables: [
      'Logotipo, paleta cromática y sistema tipográfico práctico',
      'Manual de identidad y tono de voz directo para tu equipo',
      'Plantillas listas para presentaciones, reportes y redes',
    ],
  },
];

export const LUMA_PACKAGES: PlanPackage[] = [
  {
    id: 'pkg-sprint-90',
    audience: 'Para pymes que ordenan su base',
    name: 'Aceleración Inicial 90 Días',
    modality: 'Fee mensual',
    cadence: 'Ciclo inicial de 3 meses',
    summary:
      'Ideal para negocios que quieren resultados rápidos en captación mientras ordenan su comunicación y medición.',
    includes: [
      'Plan de 90 días con máximo 3 objetivos claros',
      'Gestión de Tráfico pago + piezas de Redes sociales',
      'Punto de contacto fijo con respuesta en máx. 1 día hábil',
      'Reporte mensual de una página y revisión al día 45',
    ],
    recommendedService: 'Tráfico pago',
    highlighted: true,
  },
  {
    id: 'pkg-fee-continuo',
    audience: 'Para empresas en expansión continua',
    name: 'Fee Mensual de Crecimiento',
    modality: 'Fee mensual',
    cadence: 'Contrato recurrente mensual',
    summary:
      'Acompañamiento integral de performance y creatividad para sostener ventas todo el año y escalar canales rentables.',
    includes: [
      'Tráfico pago, Redes sociales y Contenido integrados',
      'Reunión trimestral de resultados con dirección',
      'Pruebas continuas de anuncios y optimización de embudo',
      'Planificación anticipada de renovación desde el mes 10',
    ],
    recommendedService: 'Redes sociales',
  },
  {
    id: 'pkg-branding-puntual',
    audience: 'Para marcas que renuevan su imagen',
    name: 'Proyecto Puntual de Branding',
    modality: 'Proyecto puntual',
    cadence: 'Entrega única de 4 a 6 semanas',
    summary:
      'Construcción o actualización completa de tu identidad visual y tono de voz para comunicar con claridad y solidez.',
    includes: [
      'Manual de Identidad Visual práctico y aplicable',
      'Guía de tono de voz con ejemplos concretos',
      'Kit de plantillas para reportes, propuestas y redes',
      'Sesión de transferencia para tu equipo interno',
    ],
    recommendedService: 'Branding',
  },
];

export const CLIENT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-1',
    quote:
      'Antes recibíamos reportes largos que nadie en la tienda entendía. Con Luma pasamos a ver cada semana qué anuncio trajo pedidos reales y aumentamos 34 % la facturación del semestre.',
    name: 'Helena Vasconcelos',
    role: 'Socia directora',
    company: 'Artefato Café & Mercado',
    city: 'São Paulo',
    outcome: '+34 % en ventas semestrales',
  },
  {
    id: 'test-2',
    quote:
      'La reunión del día 45 marcó la diferencia: ajustaron las creatividades antes de que nosotros lo pidiéramos. Hoy cada dólar invertido nos retorna US$ 4 en agendas confirmadas.',
    name: 'Dr. Eduardo Nogueira',
    role: 'Fundador',
    company: 'Studio Bliss Bienestar',
    city: 'Campinas',
    outcome: 'US$ 4 por cada US$ 1 invertido',
  },
  {
    id: 'test-3',
    quote:
      'Tener un punto de contacto fijo que responde en menos de un día hábil nos dio tranquilidad. Ordenamos la comunicación y superamos nuestras metas de matrícula.',
    name: 'Patrícia Alencar',
    role: 'Coordinadora de Admisiones',
    company: 'Instituto Horizonte',
    city: 'Ribeirão Preto',
    outcome: '+62 % en consultas calificadas',
  },
];

export const LUMA_FAQS: FaqItem[] = [
  {
    question: '¿Cómo funcionan los contratos en Luma Marketing?',
    answer:
      'Trabajamos en dos modalidades claras: Fee mensual (acompañamiento recurrente para crecimiento continuo) o Proyecto puntual (entregables definidos como Branding o renovación de sitio). Desde el mes 10 de un fee anual iniciamos juntos la conversación de renovación mostrando el camino del segundo año.',
  },
  {
    question: '¿Qué incluye el reporte mensual de una página?',
    answer:
      'No enviamos presentaciones interminables. Cada mes recibes una hoja clara con tres respuestas concretas: qué hicimos, qué resultado trajo en ventas o contactos (expresado en dólares siempre que sea posible) y qué ajustaremos el próximo mes.',
  },
  {
    question: '¿En cuánto tiempo responden si tengo una duda o urgencia?',
    answer:
      'Cada cliente cuenta con un punto de contacto fijo dentro de Luma, respaldado por nuestro compromiso de respuesta en máximo 1 día hábil. Además, realizamos reuniones trimestrales con quien toma las decisiones en tu empresa.',
  },
  {
    question: '¿En qué ciudades y segmentos trabajan?',
    answer:
      'Atendemos pequeñas y medianas empresas en São Paulo capital y el interior del estado (Campinas, Sorocaba, Ribeirão Preto, São José dos Campos, Santo André y Santos) en comercio minorista, salud, alimentación, educación, bienestar, turismo, servicios, inmobiliario e industria.',
  },
  {
    question: '¿Qué pasa durante los primeros 90 días de trabajo?',
    answer:
      'Seguimos un ciclo estructurado: reunión de inicio en la Semana 1, plan aprobado con máximo tres objetivos al Día 15, conversación de ajuste al Día 45 y revisión completa de resultados al Día 90 para definir el siguiente trimestre.',
  },
];

export const COVERAGE_CITIES = [
  'São Paulo',
  'Campinas',
  'Sorocaba',
  'Ribeirão Preto',
  'São José dos Campos',
  'Santo André',
  'Santos',
];

export const BUSINESS_SEGMENTS = [
  'Comercio minorista',
  'Salud',
  'Alimentación',
  'Educación',
  'Bienestar',
  'Turismo',
  'Servicios',
  'Inmobiliario',
  'Industria',
];
