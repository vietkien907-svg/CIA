import React from 'react';
import { CheckCircle2, Clock, Circle, CornerUpLeft, Navigation, ShieldCheck, ChevronRight } from 'lucide-react';

const STATUS_MAP = {
  NHAP: { label: 'Bản nháp', color: 'text-[#5E6B64]', Icon: Circle },
  CHO_LD_DON_VI: { label: 'Chờ LĐ đơn vị xác nhận', color: 'text-[#9A6B16]', Icon: Clock },
  CHO_BAN_GIAM_DOC: { label: 'Chờ Ban Giám đốc ký', color: 'text-[#9A6B16]', Icon: Clock },
  DA_DUYET_CHO_XEP: { label: 'Đã duyệt · Chờ CB P7 xếp xe', color: 'text-[#164B82]', Icon: ShieldCheck },
  CHO_LD_PHONG_7: { label: 'Chờ LĐ Phòng 7 ký ban hành', color: 'text-[#9A6B16]', Icon: Clock },
  DA_BAN_HANH: { label: 'Đã ban hành Lệnh', color: 'text-[#2B7A4B]', Icon: CheckCircle2 },
  DANG_THUC_HIEN: { label: 'Đang thực hiện (Mở GPS)', color: 'text-[#164B82] font-semibold', Icon: Navigation },
  HOAN_THANH: { label: 'Hoàn tất', color: 'text-[#2B7A4B]', Icon: CheckCircle2 },
  DA_HUY: { label: 'Đã hủy', color: 'text-[#76827B]', Icon: CornerUpLeft },
  BI_TU_CHOI: { label: 'Trả lại / Từ chối', color: 'text-[#B84A39]', Icon: CornerUpLeft },
  SAN_SANG: { label: 'Sẵn sàng', color: 'text-[#2B7A4B]', Icon: CheckCircle2 },
  DANG_CHAY: { label: 'Đang công tác', color: 'text-[#164B82]', Icon: Navigation },
  BAO_DUONG: { label: 'Đang bảo dưỡng', color: 'text-[#9A6B16]', Icon: Clock },
};

export function StatusText({ status, note }) {
  const cfg = STATUS_MAP[status] || { label: status, color: 'text-[#76827B]', Icon: Circle };
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>
        {cfg.label}
        {note ? `: ${note}` : ''}
      </span>
    </span>
  );
}

export function ApprovalStepper({ status, approvals = [] }) {
  const steps = [
    { key: 'LD_DON_VI', title: '1. LĐ Đơn vị xác nhận', activeOn: 'CHO_LD_DON_VI' },
    { key: 'BAN_GIAM_DOC', title: '2. Ban Giám đốc ký', activeOn: 'CHO_BAN_GIAM_DOC' },
    { key: 'PHONG_7', title: '3. CB Phòng 7 xếp xe', activeOn: 'DA_DUYET_CHO_XEP' },
    { key: 'LD_PHONG_7', title: '4. LĐ Phòng 7 ký ban hành', activeOn: 'CHO_LD_PHONG_7' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map((st, idx) => {
        const done = approvals.find((a) => a.cap_duyet === st.key && a.ket_qua !== 'TU_CHOI');
        const rejected = approvals.find((a) => a.cap_duyet === st.key && a.ket_qua === 'TU_CHOI');
        const isCurrent = status === st.activeOn;

        let cardCls = 'bg-white border-[#D4E3F3] text-[#5E6B64]';
        if (done) cardCls = 'bg-[#F4F8FC] border-[#A8C7E8] text-[#164B82]';
        else if (rejected) cardCls = 'bg-[#FDF5F4] border-[#E5B8B1] text-[#B84A39]';
        else if (isCurrent) cardCls = 'bg-[#FFFDF5] border-[#E5D29A] text-[#9A6B16]';

        return (
          <React.Fragment key={st.key}>
            <div className={`flex-1 min-w-[180px] rounded-lg border px-3.5 py-2.5 ${cardCls}`}>
              <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2B7A4B]" />
                ) : rejected ? (
                  <CornerUpLeft className="w-4 h-4 text-[#B84A39]" />
                ) : isCurrent ? (
                  <Clock className="w-4 h-4 text-[#9A6B16]" />
                ) : (
                  <Circle className="w-4 h-4 text-[#8A9690]" />
                )}
                <span>{st.title}</span>
              </div>
              <div className="mt-1 text-[12px] opacity-90">
                {done
                  ? `${done.nguoi_duyet} · ${done.thoi_gian.slice(5, 16)}`
                  : rejected
                  ? `${rejected.nguoi_duyet} · Từ chối`
                  : isCurrent
                  ? 'Đang chờ xử lý'
                  : 'Chưa tới bước'}
              </div>
            </div>
            {idx < steps.length - 1 && <ChevronRight className="w-4 h-4 text-[#8A9690] shrink-0" />}
          </React.Fragment>
        );
      })}
    </div>
  );
}
