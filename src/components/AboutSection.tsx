import {
  ABOUT_TEAM_IMAGE,
  COVERAGE_CITIES,
  LEADERSHIP_TEAM,
  LUMA_VALUES,
  METHODOLOGY_90_DAYS,
} from '../data/lumaStatic.ts';

export function AboutSection() {
  return (
    <section id="nosotros" className="border-b border-[#2B2B2B]/10 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="relative h-72 overflow-hidden rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7] sm:h-96 lg:h-full lg:min-h-[420px]">
              <img
                src={ABOUT_TEAM_IMAGE}
                alt="Especialistas de Luma Marketing colaborando en un proyecto para pequeñas empresas"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Nosotros · Cultura y propósito
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
              Nacimos en São Paulo en 2018 para hacer el marketing más humano y directo
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#2B2B2B]/85">
              Creemos que el marketing tiene el poder de impulsar transformaciones reales en los
              negocios locales. Nuestra cultura se refleja en los gestos del día a día: escuchamos
              antes de responder, hablamos sin siglas innecesarias y tratamos cada cuenta como la
              más importante de la casa.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#2B2B2B]/10 pt-6 sm:grid-cols-3">
              <div>
                <h3 className="text-sm font-bold text-[#17545E]">Misión</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B2B2B]/80">
                  Ayudar a pequeñas y medianas empresas a crecer con estrategia, creatividad y
                  reportes claros en dólares.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#17545E]">Visión</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B2B2B]/80">
                  Ser la agencia referente por su autenticidad, transparencia comercial y bienestar
                  compartido con clientes y equipo.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#17545E]">Meta 2027</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B2B2B]/80">
                  Crecer 25 % en facturación consolidada y renovar a nuestros clientes más allá del
                  primer año de contrato.
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-[#2B2B2B]/10 pt-5 text-sm text-[#2B2B2B]/75">
              <span className="font-semibold text-[#17545E]">Dónde atendemos: </span>
              {COVERAGE_CITIES.join(' · ')}
            </div>
          </div>
        </div>

        {/* 4 Values */}
        <div className="mt-16 border-t border-[#2B2B2B]/10 pt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Nuestros valores
            </p>
            <h3 className="mt-2 text-2xl font-bold text-[#17545E] sm:text-3xl">
              Cuatro principios que guían cada entrega
            </h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {LUMA_VALUES.map((val) => (
              <div
                key={val.number}
                className="rounded-xl border border-[#2B2B2B]/10 bg-[#F3EFE7] p-6"
              >
                <span className="font-display text-lg font-bold text-[#E0812F] tabular-nums">
                  {val.number}.
                </span>
                <h4 className="mt-2 text-lg font-bold text-[#17545E]">{val.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-[#2B2B2B]/80">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* First 90 Days */}
        <div className="mt-16 rounded-2xl bg-[#17545E] p-8 text-white sm:p-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
                Cómo cuidamos a cada cliente
              </p>
              <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Tu recorrido en los primeros 90 días
              </h3>
            </div>
            <p className="max-w-md text-sm text-white/80">
              Un punto de contacto fijo responde tus dudas en máximo 1 día hábil y lidera tu
              reporte mensual de una página.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {METHODOLOGY_90_DAYS.map((step) => (
              <div
                key={step.day}
                className="rounded-xl border border-white/15 bg-white/5 p-5"
              >
                <p className="font-display text-sm font-bold text-[#E0812F]">{step.day}</p>
                <h4 className="mt-1.5 text-base font-bold text-white">{step.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{step.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Leadership Table (Manual de Cultura) */}
        <div className="mt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
                Quién lidera
              </p>
              <h3 className="mt-2 text-2xl font-bold text-[#17545E]">
                El equipo al frente de cada área
              </h3>
            </div>
            <p className="text-sm text-[#2B2B2B]/70">
              Cerca de 40 personas conectadas en creatividad, performance y atención cercana.
            </p>
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-[#2B2B2B]/12 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#17545E] text-white">
                  <th className="px-5 py-3.5 font-semibold">Nombre</th>
                  <th className="px-5 py-3.5 font-semibold">Área</th>
                  <th className="px-5 py-3.5 font-semibold">Responsabilidad principal</th>
                </tr>
              </thead>
              <tbody>
                {LEADERSHIP_TEAM.map((leader, idx) => (
                  <tr
                    key={leader.name}
                    className={idx % 2 === 1 ? 'bg-[#F3EFE7]/75' : 'bg-white'}
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#17545E] whitespace-nowrap">
                      {leader.name}
                    </td>
                    <td className="px-5 py-3.5 text-[#2B2B2B] whitespace-nowrap">{leader.role}</td>
                    <td className="px-5 py-3.5 text-[#2B2B2B]/80">{leader.focus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
