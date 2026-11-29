'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

export function MarkdownView({ content, className = '' }: MarkdownViewProps) {
  return (
    <div className={`prose-sm max-w-none text-inherit leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-lg font-bold text-[#FFFFFF] mt-3 mb-2 font-serif">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-bold text-[#FFFFFF] mt-3 mb-1.5 font-serif border-b border-[#6C5636]/30 pb-1">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-[#FFFFFF] mt-2.5 mb-1">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-semibold text-[#FFFFFF] mt-2 mb-1">{children}</h4>
          ),
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-bold text-[#FFFFFF]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-[#D6CFC4]">{children}</em>,
          ul: ({ children }) => (
            <ul className="list-disc list-outside pl-5 mb-2 space-y-0.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside pl-5 mb-2 space-y-0.5">{children}</ol>
          ),
          li: ({ children }) => <li className="text-inherit">{children}</li>,
          hr: () => <hr className="border-t border-[#6C5636]/40 my-3" />,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#856B44] pl-3 py-0.5 my-2 italic text-[#D6CFC4]/90 bg-[#12110D]/50 rounded-r">
              {children}
            </blockquote>
          ),
          code: ({ className, children, ...props }) => {
            const isInline = !className && typeof children === 'string' && !children.includes('\n');
            if (isInline) {
              return (
                <code
                  className="bg-[#090907] text-[#D6CFC4] px-1.5 py-0.5 rounded text-[11px] font-mono border border-[#6C5636]/30"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <pre className="bg-[#090907] border border-[#6C5636]/40 text-[#D6CFC4] p-3 rounded-lg overflow-x-auto text-xs font-mono my-2">
                <code {...props}>{children}</code>
              </pre>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 rounded-lg border border-[#6C5636]/40">
              <table className="w-full text-left text-xs border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#1C1813] text-[#FFFFFF] border-b border-[#6C5636]/40 font-semibold font-mono">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-[#6C5636]/20 bg-[#0E0D0A]/70">{children}</tbody>
          ),
          tr: ({ children }) => <tr className="hover:bg-[#1A1813]/60 transition-colors">{children}</tr>,
          th: ({ children }) => <th className="px-3 py-2 text-[11px] font-mono">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2 text-inherit">{children}</td>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B89868] hover:text-[#FFFFFF] underline transition-colors"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
