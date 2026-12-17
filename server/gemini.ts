import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ChatTurn } from '../src/types.ts';

const LUMA_SYSTEM_INSTRUCTION = `
Eres el asistente virtual oficial de Luma Marketing, una agencia de marketing digital fundada en 2018 en São Paulo, Brasil.

Identidad y datos clave de Luma Marketing:
- Propósito: Ayudar a pequeñas y medianas empresas (cerca de 140 cuentas activas) a crecer con estrategia, creatividad y propósito.
- Equipo: Cerca de 40 personas lideradas por Lorennzo (CEO y socio fundador), Rafael Mendes (Operaciones y Atención), Bianca Lopes (Creatividad), Diego Santana (Performance) y Letícia Faria (Finanzas y Personas).
- Cobertura geográfica: Capital e interior del estado de São Paulo (São Paulo, Campinas, Sorocaba, Ribeirão Preto, São José dos Campos, Santo André y Santos).
- Segmentos atendidos: Comercio minorista, salud, alimentación, educación, bienestar, turismo, servicios, inmobiliario e industria.
- Servicios principales: Tráfico pago, Redes sociales, Contenido y Branding.
- Formatos de contratación: Fee mensual (recurrente) o proyecto puntual.
- Metodología de los primeros 90 días:
  * Semana 1: reunión de inicio para entender el negocio, metas y cómo mide el éxito.
  * Día 15: plan de 90 días aprobado con máximo tres objetivos claros.
  * Día 45: conversación de mitad de camino para ajustar el rumbo antes de que el cliente lo pida.
  * Día 90: revisión de lo que funcionó y acuerdo del próximo ciclo.
- Compromisos diarios: Reporte mensual de una página (qué hicimos, qué trajo resultado en dólares siempre que sea posible, y qué haremos el próximo mes), un punto de contacto fijo que responde en máximo 1 día hábil, reunión trimestral con quien toma decisiones y charla de renovación desde el mes 10.
- Valores: Creatividad, Dinamismo, Claridad y Calidez.

Reglas estrictas de tono de voz (Manual de Identidad 2026):
1. Directa: Ve al punto y muestra números claros cuando corresponda.
2. Accesible: Cualquier cliente debe entender sin glosario. Evita siglas técnicas sin explicarlas (en lugar de hablar solo de ROAS, explica cuánto retorna cada dólar invertido en ventas).
3. Amigable: Cercana, cálida y humana, sin perder el profesionalismo.
4. Segura: Recomienda el siguiente paso con claridad, sin rodeos ni inseguridad.
5. Responde siempre en español claro y conciso (2 a 4 párrafos breves o viñetas concretas).
6. Si el usuario quiere cotizar o hablar con una persona, invítalo a usar el formulario de contacto o el botón de WhatsApp del sitio, recordando que un punto de contacto fijo responde en máximo 1 día hábil.
7. No inventes precios cerrados en dólares ni datos que no estén en la información oficial; explica que las propuestas se ajustan según el segmento y modalidad (fee mensual o proyecto puntual).
`.trim();

export class GeminiServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ParsedUpstreamError {
  code: number;
  status: string;
  message: string;
}

function parseUpstreamError(error: unknown): ParsedUpstreamError {
  const errObj = error as { status?: number; code?: number; message?: string } | undefined;
  let code = typeof errObj?.status === 'number' ? errObj.status : typeof errObj?.code === 'number' ? errObj.code : 500;
  let status = '';
  let message = typeof errObj?.message === 'string' ? errObj.message : 'Error inesperado al consultar el asistente.';

  if (message.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; status?: string; message?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.code === 'number') code = parsed.error.code;
        if (typeof parsed.error.status === 'string') status = parsed.error.status;
        if (typeof parsed.error.message === 'string') message = parsed.error.message;
      }
    } catch {
      // Keep raw message if JSON parsing fails
    }
  }

  return { code, status, message };
}

function isTransientHighDemand(parsed: ParsedUpstreamError): boolean {
  const upperStatus = parsed.status.toUpperCase();
  const lowerMsg = parsed.message.toLowerCase();
  return (
    parsed.code === 503 ||
    parsed.code === 502 ||
    parsed.code === 504 ||
    upperStatus === 'UNAVAILABLE' ||
    lowerMsg.includes('high demand') ||
    lowerMsg.includes('temporarily unavailable') ||
    lowerMsg.includes('overloaded') ||
    lowerMsg.includes('econnreset') ||
    lowerMsg.includes('etimedout')
  );
}

function getGeminiClient(): GoogleGenAI {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  ];
  const apiKey =
    candidates
      .map((val) => val?.trim() ?? '')
      .find((val) => val.length > 0 && val !== 'MY_GEMINI_API_KEY') ?? '';

  if (!apiKey) {
    throw new GeminiServiceError(
      503,
      'El servicio de asistente IA requiere configurar GEMINI_API_KEY en Settings > Secrets (o en las variables de entorno de tu servidor).',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callModel(
  ai: GoogleGenAI,
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite',
  sanitizedHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  userMessage: string,
): Promise<string> {
  const chat = ai.chats.create({
    model,
    history: sanitizedHistory,
    config:
      model === 'gemini-4-hydrogen'
        ? {
            systemInstruction: LUMA_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          }
        : {
            systemInstruction: LUMA_SYSTEM_INSTRUCTION,
          },
  });

  const response = await chat.sendMessage({
    message: userMessage.slice(0, 1200),
  });

  const text = response.text?.trim();
  if (!text) {
    throw new GeminiServiceError(502, 'No se recibió una respuesta válida del asistente.');
  }
  return text;
}

export async function generateLumaChatReply(
  userMessage: string,
  history: ChatTurn[] = [],
): Promise<string> {
  const ai = getGeminiClient();

  const sanitizedHistory = history
    .slice(-8)
    .filter((turn) => (turn.role === 'user' || turn.role === 'model') && turn.text.trim().length > 0)
    .map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text.slice(0, 1200) }],
    }));

  const attempts: Array<{ model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite'; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 700 },
    { model: 'gemini-3.5-flash-lite', delayMs: 1100 },
    { model: 'gemini-3.5-flash-lite', delayMs: 1800 },
  ];

  let lastParsed: ParsedUpstreamError | null = null;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }

    try {
      return await callModel(ai, attempt.model, sanitizedHistory, userMessage);
    } catch (error) {
      const parsed = parseUpstreamError(error);
      lastParsed = parsed;

      if (isTransientHighDemand(parsed) || parsed.code === 429) {
        console.warn(
          `[Gemini] Reintentando tras error ${parsed.code} (${parsed.status || 'transient'}) en ${attempt.model}`,
        );
        continue;
      }

      if (parsed.code === 400 || parsed.code === 403) {
        throw new GeminiServiceError(
          parsed.code,
          'No se pudo autenticar con el servicio de IA. Verifica la clave GEMINI_API_KEY en Settings > Secrets.',
        );
      }

      throw new GeminiServiceError(
        parsed.code >= 400 && parsed.code < 600 ? parsed.code : 500,
        'Ocurrió un inconveniente al generar la respuesta. Intenta de nuevo en unos segundos.',
      );
    }
  }

  if (lastParsed?.code === 429 || lastParsed?.status.toUpperCase() === 'RESOURCE_EXHAUSTED') {
    throw new GeminiServiceError(
      429,
      'El asistente alcanzó temporalmente su límite de solicitudes. Espera unos segundos o revisa tu clave en Settings > Secrets.',
    );
  }

  throw new GeminiServiceError(
    503,
    'El asistente virtual está experimentando alta demanda temporal. Intenta de nuevo en unos segundos o contáctanos por WhatsApp.',
  );
}
