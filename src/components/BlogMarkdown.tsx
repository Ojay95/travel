'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface BlogMarkdownProps {
  content: string;
}

export default function BlogMarkdown({ content }: BlogMarkdownProps) {
  return (
    <div className="text-slate-700 text-[16px] leading-[1.78] space-y-5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 pt-4 pb-1 text-balance">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-950 pt-6 pb-1 border-b border-slate-200/80 text-balance">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-display font-bold text-slate-900 pt-4 text-balance">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-[1.78] text-slate-700">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-2 text-slate-700 marker:text-blue-600">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-2 text-slate-700 marker:font-semibold marker:text-slate-900">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed pl-1">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-slate-950">{children}</strong>,
          em: ({ children }) => <em className="italic text-slate-600">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="my-6 py-4 px-2 border-y border-slate-200 text-slate-800 italic text-lg leading-relaxed">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[13px]">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left border-collapse text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{children}</th>,
          td: ({ children }) => (
            <td className="px-4 py-3 border-t border-slate-100 text-slate-700 tabular-nums align-top">
              {children}
            </td>
          ),
          a: ({ href, children }) => {
            const safeHref = typeof href === 'string' && /^(https?:\/\/|\/)/i.test(href) ? href : '#';
            const isExternal = safeHref.startsWith('http');
            return (
              <a
                href={safeHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="text-blue-600 font-medium underline underline-offset-4 decoration-blue-200 hover:decoration-blue-600 transition-colors"
              >
                {children}
              </a>
            );
          },
          hr: () => <hr className="my-8 border-slate-200" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
