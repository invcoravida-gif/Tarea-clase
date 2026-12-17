import { MessageCircle, MessageSquare, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/api.ts';
import type { ChatTurn } from '../types.ts';

interface ChatbotWidgetProps {
  whatsappNumber?: string;
  onGoToContact: () => void;
}

const STARTER_QUESTIONS = [
  '¿Cómo funciona el plan de 90 días?',
  '¿Qué incluye el reporte mensual?',
  '¿Cuánto cuesta contratar tráfico pago?',
];

export function ChatbotWidget({ whatsappNumber = '', onGoToContact }: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isEndpointUnavailable, setIsEndpointUnavailable] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: 'Hola, soy el asistente de Luma Marketing. Te respondo de forma directa sobre nuestros servicios, planes de 90 días y reportes mensuales. ¿En qué te ayudo hoy?',
    },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);
  const cleanWhatsapp = whatsappNumber.replace(/[^\d]/g, '');

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string, isRetry = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setErrorMsg('');
    setIsEndpointUnavailable(false);
    setLastFailedPrompt(null);
    const historyForApi = isRetry ? messages.slice(0, -1) : messages;
    if (!isRetry) {
      setMessages([...messages, { role: 'user', text: trimmed }]);
      setInput('');
    }
    setLoading(true);

    try {
      const { reply } = await api.sendChat(trimmed, historyForApi);
      setMessages((prev) => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      setLastFailedPrompt(trimmed);
      if (rawMsg.includes('404') || rawMsg.toLowerCase().includes('failed to fetch')) {
        setIsEndpointUnavailable(true);
        setErrorMsg(
          'El asistente IA necesita el servidor activo para responder. Mientras actualizas tu despliegue, puedes enviar tu consulta directa por WhatsApp o Contacto.',
        );
      } else {
        setErrorMsg(rawMsg || 'No pudimos conectar con el asistente en este momento.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex cursor-pointer items-center gap-2.5 rounded-full bg-[#17545E] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.02] hover:bg-[#12424a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0812F]"
          aria-label="Abrir asistente virtual de Luma Marketing"
        >
          <MessageSquare className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
          <span className="whitespace-nowrap">Asistente Luma</span>
        </button>
      ) : (
        <section
          aria-label="Asistente virtual de Luma Marketing"
          className="flex h-[500px] max-h-[80vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#2B2B2B]/15 bg-white shadow-xl sm:w-[390px]"
        >
          <header className="flex items-center justify-between bg-[#17545E] px-5 py-3.5 text-white">
            <div>
              <h2 className="text-sm font-bold text-white">Asistente Luma Marketing</h2>
              <p className="text-xs text-white/75">Respuestas claras sobre estrategia y planes</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar asistente"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F3EFE7] p-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#17545E] text-white'
                      : 'border border-[#2B2B2B]/10 bg-white text-[#2B2B2B]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[#2B2B2B]/10 bg-white px-4 py-2.5 text-xs text-[#2B2B2B]/70">
                  Escribiendo respuesta...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="space-y-2.5 rounded-xl border border-[#C2553D]/30 bg-[#C2553D]/10 px-3.5 py-2.5 text-xs font-medium text-[#C2553D]"
              >
                <p>{errorMsg}</p>
                <div className="flex flex-wrap gap-2">
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedPrompt, true)}
                      className="cursor-pointer rounded-md bg-[#C2553D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#a84630]"
                    >
                      Reintentar
                    </button>
                  )}
                  {isEndpointUnavailable && cleanWhatsapp && lastFailedPrompt && (
                    <a
                      href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                        `Hola Luma Marketing, tengo esta consulta: ${lastFailedPrompt}`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-[#17545E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#12424a]"
                    >
                      <MessageCircle className="h-3 w-3 text-[#E0812F]" aria-hidden="true" />
                      Enviar por WhatsApp
                    </a>
                  )}
                  {isEndpointUnavailable && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onGoToContact();
                      }}
                      className="cursor-pointer rounded-md border border-[#17545E]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#17545E] hover:bg-[#17545E]/5"
                    >
                      Ir a contacto
                    </button>
                  )}
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="space-y-1.5 pt-2">
                <p className="text-[11px] font-semibold text-[#2B2B2B]/65 uppercase">
                  Preguntas frecuentes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="cursor-pointer rounded-lg border border-[#17545E]/20 bg-white px-3 py-1.5 text-left text-xs font-medium text-[#17545E] hover:border-[#E0812F] hover:text-[#E0812F]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-[#2B2B2B]/10 bg-white px-3 py-2">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#2B2B2B]/65">
              <span>¿Prefieres hablar con una persona?</span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onGoToContact();
                }}
                className="cursor-pointer font-semibold text-[#E0812F] hover:underline"
              >
                Ir a contacto
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribe tu consulta..."
                aria-label="Escribe tu consulta para el asistente"
                className="flex-1 rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/50 px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[#E0812F] text-white transition-colors duration-150 hover:bg-[#c97024] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Enviar mensaje"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
