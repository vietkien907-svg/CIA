import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Thẻ dữ liệu đẩy dọc cho màn hình điện thoại (Cách 1).
 * Mặc định hiện tiêu đề + trạng thái + dòng tóm tắt; chạm để đẩy dọc mở 100% trường dữ liệu chia 2 cột.
 */
export function MobileAccordionCard({
  title,
  badge,
  subtitle,
  fields = [],
  actions = null,
  defaultOpen = false,
  onHeaderExtraClick = null,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={`bg-white border rounded-2xl overflow-hidden shadow-2xs transition-colors ${
        open ? 'border-[#2E6B4E]' : 'border-[#DCE5DF]'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (onHeaderExtraClick) onHeaderExtraClick();
        }}
        className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-2 cursor-pointer ${
          open ? 'bg-[#F4F9F6]' : 'bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-[15px] font-bold text-[#1D4E35] leading-snug">{title}</span>
            {badge && <span className="shrink-0">{badge}</span>}
          </div>
          {subtitle && (
            <div className="text-[12.5px] text-[#4B5751] mt-1 leading-snug line-clamp-2">{subtitle}</div>
          )}
        </div>
        <ChevronDown
          className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#1D4E35]' : 'text-[#5E6B64]'
          }`}
        />
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#E6EEE9] space-y-2.5">
          <div className="grid grid-cols-2 gap-2 text-[12.5px]">
            {fields.map((f, idx) => (
              <div
                key={idx}
                className={`bg-[#F8FAF9] border border-[#E6ECE8] rounded-xl p-2.5 ${
                  f.span2 ? 'col-span-2' : ''
                }`}
              >
                <div className="text-[10.5px] font-medium text-[#5E6B64]">{f.label}</div>
                <div
                  className={`mt-0.5 leading-snug break-words ${
                    f.highlight ? 'font-bold text-[#1D4E35]' : 'font-semibold text-[#1B2420]'
                  }`}
                >
                  {f.value ?? '—'}
                </div>
              </div>
            ))}
          </div>
          {actions && <div className="pt-1 flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
    </div>
  );
}

/**
 * Thanh gợi ý nhỏ chỉ hiện trên điện thoại (< 768px) cho các bảng đối chiếu số liệu ghim cột đầu (Cách 2).
 */
export function StickyTableHint({ colName = 'cột đầu' }) {
  return (
    <div className="md:hidden mb-2 text-[11.5px] text-[#265840] bg-[#EEF5F1] border border-[#D4E6DC] rounded-xl px-3 py-2 flex items-center justify-between">
      <span>
        Cột <strong>{colName}</strong> đứng yên — vuốt ngang để xem đủ các cột
      </span>
      <span className="font-bold">→</span>
    </div>
  );
}
