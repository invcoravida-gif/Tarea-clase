import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { LUMA_FAQS } from '../data/lumaStatic.ts';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="border-b border-[#2B2B2B]/10 bg-[#F3EFE7] py-16 lg:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
            Preguntas frecuentes
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
            Respuestas directas antes de empezar
          </h2>
        </div>

        <div className="mt-10 divide-y divide-[#2B2B2B]/10 rounded-2xl border border-[#2B2B2B]/10 bg-white">
          {LUMA_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors duration-150 hover:bg-[#F3EFE7]/50"
                >
                  <span className="text-base font-semibold text-[#17545E]">{item.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#E0812F] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-[#2B2B2B]/85 sm:text-base">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
