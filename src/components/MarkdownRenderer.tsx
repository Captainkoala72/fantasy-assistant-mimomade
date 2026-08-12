/* ─────────────────────────────────────────────────────────
   MarkdownRenderer – renders chat content as rich Markdown
   ───────────────────────────────────────────────────────── */

"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const markdownComponents: Components = {
  table: ({ children, ...props }) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-slate-700/50">
      <table
        className="min-w-full text-sm border-collapse"
        {...props}
      >
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead className="bg-slate-800/60" {...props}>
      {children}
    </thead>
  ),
  th: ({ children, ...props }) => (
    <th
      className="px-3 py-2 text-left text-xs font-semibold text-lime-400 uppercase tracking-wider border-b border-slate-700/50"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td
      className="px-3 py-2 text-sm text-slate-200 border-b border-slate-800/30"
      {...props}
    >
      {children}
    </td>
  ),
  ul: ({ children, ...props }) => (
    <ul className="list-disc pl-5 space-y-1 my-2" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol className="list-decimal pl-5 space-y-1 my-2" {...props}>
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li className="text-slate-200" {...props}>
      {children}
    </li>
  ),
  strong: ({ children, ...props }) => (
    <strong className="font-bold text-lime-300" {...props}>
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em className="italic text-slate-300" {...props}>
      {children}
    </em>
  ),
  h1: ({ children, ...props }) => (
    <h1
      className="text-xl font-bold text-white mt-4 mb-2 border-b border-slate-700/50 pb-1"
      {...props}
    >
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2
      className="text-lg font-bold text-white mt-3 mb-2"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 className="text-base font-semibold text-lime-300 mt-2 mb-1" {...props}>
      {children}
    </h3>
  ),
  code: ({ children, className, ...props }) => {
    const isInline = !className;
    if (isInline) {
      return (
        <code
          className="bg-slate-800/80 text-lime-300 px-1.5 py-0.5 rounded text-xs font-mono"
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children, ...props }) => (
    <pre
      className="bg-slate-900/80 border border-slate-700/50 rounded-lg p-3 my-3 overflow-x-auto text-sm font-mono"
      {...props}
    >
      {children}
    </pre>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      className="border-l-4 border-lime-500/50 pl-4 my-3 text-slate-300 italic"
      {...props}
    >
      {children}
    </blockquote>
  ),
  a: ({ children, href, ...props }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-lime-400 hover:text-lime-300 underline decoration-lime-400/30 hover:decoration-lime-300/60 transition-colors"
      {...props}
    >
      {children}
    </a>
  ),
  hr: ({ ...props }) => (
    <hr className="border-slate-700/50 my-4" {...props} />
  ),
};

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {content}
    </ReactMarkdown>
  );
}
