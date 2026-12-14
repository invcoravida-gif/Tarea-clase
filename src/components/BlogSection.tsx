import { ArrowRight, X } from 'lucide-react';
import { useState } from 'react';
import type { BlogPost } from '../types.ts';

interface BlogSectionProps {
  posts: BlogPost[];
  loading: boolean;
}

const BLOG_CATEGORIES = ['Todos', 'Estrategia', 'Tráfico pago', 'Redes sociales', 'Branding'] as const;

export function BlogSection({ posts, loading }: BlogSectionProps) {
  const [category, setCategory] = useState<(typeof BLOG_CATEGORIES)[number]>('Todos');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visiblePosts =
    category === 'Todos' ? posts : posts.filter((p) => p.category === category);

  return (
    <section id="blog" className="border-b border-[#2B2B2B]/10 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Blog de Luma
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
              Ideas prácticas de marketing para aplicar hoy en tu negocio
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-[#F3EFE7] p-1"
            role="group"
            aria-label="Filtrar artículos por tema"
          >
            {BLOG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  category === cat
                    ? 'bg-[#17545E] text-white'
                    : 'text-[#2B2B2B]/75 hover:text-[#17545E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7]"
              />
            ))}
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7] p-8 text-center">
            <p className="text-sm text-[#2B2B2B]/80">
              No hay artículos publicados en esta categoría todavía.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {visiblePosts.map((post) => {
              const showFallback = !post.imageUrl || failedImages[post.id];
              return (
                <article
                  key={post.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2B2B2B]/12 bg-[#F3EFE7]"
                >
                  {!showFallback && (
                    <div className="h-48 overflow-hidden bg-[#17545E]">
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-medium text-[#2B2B2B]/65">
                        {post.category} · {post.publishedAt} · {post.readTime}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-[#17545E]">{post.title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#2B2B2B]/85">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#2B2B2B]/10 pt-4">
                      <span className="text-xs font-medium text-[#2B2B2B]/70">
                        Por {post.author}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePost(post)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#17545E] hover:text-[#E0812F]"
                      >
                        Leer artículo
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-title"
        >
          <article className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#2B2B2B]/65">
                  {activePost.category} · {activePost.publishedAt} · {activePost.readTime}
                </p>
                <h3 id="blog-modal-title" className="mt-1.5 text-2xl font-bold text-[#17545E]">
                  {activePost.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#E0812F]">
                  Escrito por {activePost.author}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#2B2B2B]/15 text-[#2B2B2B] hover:bg-[#F3EFE7]"
                aria-label="Cerrar artículo"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activePost.imageUrl && !failedImages[activePost.id] && (
              <div className="mt-5 h-56 overflow-hidden rounded-xl">
                <img
                  src={activePost.imageUrl}
                  alt={activePost.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="mt-6 space-y-4 text-base leading-relaxed text-[#2B2B2B]/90">
              {activePost.content.split('\n\n').map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
