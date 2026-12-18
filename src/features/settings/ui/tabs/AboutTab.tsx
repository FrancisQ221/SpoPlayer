import { SparklesLine } from "@mingcute/react";
import { APP_VERSION } from "@/shared/config/version";
import { SettingBlock, SettingRow, SettingSection } from "../controls";

function CodeIaLogoMark({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_0_16px_rgba(99,102,241,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="codeia-ring" x1="18" y1="18" x2="102" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="codeia-code" x1="36" y1="36" x2="96" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
      </defs>

      {/* Outer glowing arc */}
      <path
        d="M84 26A40 40 0 1 0 84 94"
        stroke="url(#codeia-ring)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M78 35A29 29 0 1 0 78 85"
        stroke="url(#codeia-ring)"
        strokeWidth="2.5"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {/* Circuit traces */}
      <line x1="10" y1="49" x2="36" y2="49" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
      <line x1="6" y1="60" x2="32" y2="60" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <line x1="12" y1="71" x2="38" y2="71" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="10" cy="49" r="3" fill="#22d3ee" />
      <circle cx="6" cy="60" r="3" fill="#38bdf8" />
      <circle cx="12" cy="71" r="3" fill="#818cf8" />

      {/* Code brackets </> */}
      <path
        d="M52 46L39 60L52 74"
        stroke="url(#codeia-code)"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M78 46L91 60L78 74"
        stroke="url(#codeia-code)"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="70"
        y1="42"
        x2="60"
        y2="78"
        stroke="url(#codeia-code)"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const CREATORS = [
  {
    name: "FrancisQ221",
    role: "Fundador & Arquitecto",
    badge: "Persona #1",
    url: "https://github.com/FrancisQ221",
    accent: "from-cyan-400/20 to-indigo-500/20 border-cyan-400/30",
    description:
      "Al volante de Code IA y creador de SpoPlayer. Encargado de la dirección del proyecto, la arquitectura de escritorio y cada detalle de experiencia.",
  },
  {
    name: "soycriss",
    role: "Co-creador & Apoyo Clave",
    badge: "Persona #2",
    url: "https://github.com/soycriss1234",
    accent: "from-indigo-500/20 to-violet-500/20 border-indigo-400/30",
    description:
      "Impulso constante en los momentos más exigentes del desarrollo, criterio cercano al usuario y aportes que, aunque sutiles, marcan la diferencia.",
  },
  {
    name: "Inteligencia Artificial",
    role: "El Acelerador Técnico",
    badge: "Co-piloto IA",
    url: null,
    accent: "from-emerald-400/15 to-cyan-500/15 border-emerald-400/30",
    description:
      "Integrada en el corazón de Code IA para iterar rápido, refinar el motor de audio, optimizar la interfaz y convertir ideas ambiciosas en realidad.",
  },
] as const;

export function AboutTab({ searchQuery }: { searchQuery?: string }) {
  const matchesSearch = (text: string) => {
    if (!searchQuery || !searchQuery.trim()) return true;
    return text.toLowerCase().includes(searchQuery.toLowerCase().trim());
  };

  return (
    <div className="flex flex-col gap-[18px]">
      {/* Code IA Studio Hero */}
      {matchesSearch("Code IA software hecho por personas experiencia volante acelerador SpoPlayer") && (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-400/25 bg-[#090d16] p-5 sm:p-6 shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
          {/* Subtle technical grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(129,140,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(129,140,248,0.22) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-indigo-500/20 blur-[64px]" />
          <div className="pointer-events-none absolute -left-10 -bottom-16 h-44 w-44 rounded-full bg-cyan-400/15 blur-[56px]" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-white/[0.03] border border-white/[0.08] shrink-0">
              <CodeIaLogoMark size={58} />
            </div>

            <div className="flex flex-col gap-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                  Software hecho por personas + IA
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10.5px] text-white/70">
                  SpoPlayer v{APP_VERSION}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  CODE
                </span>
                <span className="relative inline-flex items-center justify-center rounded-lg border border-indigo-400/60 bg-[#0d1326] px-2.5 py-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white shadow-[0_0_20px_rgba(99,102,241,0.35)]">
                  IA
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-cyan-300" />
                </span>
              </div>

              <p className="font-mono text-[11.5px] uppercase tracking-[0.08em] text-cyan-200/90 m-0">
                &gt; Tu experiencia al volante, la IA en el acelerador.
              </p>

              <p className="text-[13px] text-white/70 leading-relaxed m-0 max-w-2xl">
                Creamos aplicaciones gratuitas, rápidas y sin publicidad, diseñadas por dos personas y potenciadas con inteligencia artificial.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Origin & Philosophy */}
      <SettingSection label="Origen & Filosofía">
        <SettingBlock
          title="Cómo nació Code IA"
          description="El origen de nuestro pequeño estudio independiente y por qué construimos SpoPlayer."
          searchQuery={searchQuery}
        >
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 space-y-2.5 text-[12.5px] text-white/75 leading-relaxed">
            <p className="m-0">
              <strong className="text-white">Code IA</strong> nació de una inconformidad cotidiana: el software moderno se volvió lento, lleno de anuncios, muros de pago y funciones pensadas para retener atención en lugar de respetar al usuario.
            </p>
            <p className="m-0">
              Dos personas decidieron tomar el volante con una regla clara: construir aplicaciones de escritorio ligeras, gratuitas y directas al grano, usando la inteligencia artificial como acelerador de ingeniería — nunca como sustituto del criterio humano.
            </p>
            <p className="m-0">
              Así surgió <strong className="text-[var(--accent-primary,#00f59b)]">SpoPlayer</strong>, la primera app del catálogo de Code IA: música sin suscripciones ni publicidad, letras sincronizadas palabra por palabra, visualizadores reactivos y personalización completa.
            </p>
          </div>
        </SettingBlock>

        <SettingRow
          title="Principios de desarrollo"
          description="Cero anuncios, cero suscripciones ocultas, código abierto y enfoque en velocidad."
          searchQuery={searchQuery}
          control={
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary,#00f59b)]/30 bg-[var(--accent-primary,#00f59b)]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-primary,#00f59b)]">
              <SparklesLine size={13} />
              Software libre
            </span>
          }
        />
      </SettingSection>

      {/* Creators */}
      <SettingSection label="Creadores & Equipo">
        <SettingBlock
          title="Dos personas al volante + IA en el acelerador"
          description="Las mentes y herramientas detrás de Code IA y SpoPlayer."
          searchQuery={searchQuery}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {CREATORS.map((member) => (
              <div
                key={member.name}
                className={`flex flex-col justify-between gap-3 rounded-xl border bg-gradient-to-br p-3.5 ${member.accent}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                      {member.badge}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-[14px] font-bold text-white m-0">
                      {member.name}
                    </h4>
                    <span className="text-[11.5px] font-medium text-cyan-200/85">
                      {member.role}
                    </span>
                  </div>
                  <p className="text-[12px] text-white/70 leading-relaxed m-0 pt-1">
                    {member.description}
                  </p>
                </div>

                {member.url ? (
                  <a
                    href={member.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-black/25 px-3 py-1.5 text-[11.5px] font-semibold text-white/90 hover:bg-white/10 transition-colors no-underline"
                  >
                    Ver perfil en GitHub →
                  </a>
                ) : (
                  <span className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-black/20 px-3 py-1.5 font-mono text-[11px] text-emerald-300/90">
                    Modo Turbo Activo
                  </span>
                )}
              </div>
            ))}
          </div>
        </SettingBlock>
      </SettingSection>

      {/* Community & Support */}
      <SettingSection label="Comunidad & Soporte">
        <SettingRow
          title="Código en GitHub"
          description="Explora el código fuente, releases oficiales y novedades de SpoPlayer."
          searchQuery={searchQuery}
          control={
            <a
              href="https://github.com/FrancisQ221/SpoPlayer"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/[0.12] transition-colors no-underline"
            >
              Abrir repositorio →
            </a>
          }
        />

        <SettingRow
          title="Reportar un problema"
          description="¿Encontraste un fallo o tienes una sugerencia para mejorar SpoPlayer?"
          searchQuery={searchQuery}
          control={
            <a
              href="https://github.com/FrancisQ221/SpoPlayer/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/[0.12] transition-colors no-underline"
            >
              Crear issue →
            </a>
          }
        />
      </SettingSection>

      {/* Footer matching Code IA capture */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 border-t border-white/[0.08] font-mono text-[11px] text-white/50">
        <span>© 2026 Code IA</span>
        <span>Software libre, hecho para durar.</span>
      </div>
    </div>
  );
}
