'use client';

import React from 'react';

/**
 * Cleanly renders passage text or Markdown pipe tables (e.g. SHL Numerical tables).
 */
export function PassagePanel({
  passage,
}: {
  passage: {
    id: string;
    title: string;
    contentType: string;
    content: string;
    imageUrl: string | null;
    audioUrl: string | null;
  };
}) {
  const isTable = passage.contentType === 'table' || passage.content.includes('|');

  const renderTable = (content: string) => {
    const lines = content
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('|'));
    const rows = lines
      .map((line) =>
        line
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim())
      )
      .filter((cells) => !cells.every((c) => /^[-:\s]+$/.test(c)));

    if (rows.length === 0) return <p className="text-[13px] text-[#344054]">{content}</p>;

    const [header, ...bodyRows] = rows;
    return (
      <div className="overflow-x-auto rounded-xl border border-[#EAECF0] bg-white">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="bg-[#F9FAFB] border-b border-[#EAECF0]">
              {header.map((col, idx) => (
                <th
                  key={idx}
                  className="px-3.5 py-2.5 font-semibold text-[#101828] whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.map((r, rIdx) => (
              <tr
                key={rIdx}
                className="border-b last:border-b-0 border-[#F2F4F7] hover:bg-[#F9FAFB]"
              >
                {r.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 text-[#344054] ${
                      cIdx > 0 ? 'tabular-nums' : 'font-medium text-[#101828]'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-5 h-full">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[#F4F3FF] text-[#4C3EE8] border border-[#E0DEFF]">
          {isTable ? 'Tabel Data' : 'Bacaan'}
        </span>
      </div>
      <h2 className="text-[15px] font-bold text-[#101828] mb-3">{passage.title}</h2>
      {passage.imageUrl ? (
        <img
          src={passage.imageUrl}
          alt={passage.title}
          className="w-full rounded-xl border border-[#EAECF0] mb-3"
        />
      ) : null}
      {isTable ? (
        renderTable(passage.content)
      ) : (
        <div className="text-[14px] leading-relaxed text-[#344054] whitespace-pre-line">
          {passage.content}
        </div>
      )}
    </div>
  );
}
