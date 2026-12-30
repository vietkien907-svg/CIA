import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';
import { MobileAccordionCard } from '../../shared/MobileAccordionCard';

export default function AssetsPage({ initialTab }) {
  const [tab, setTab] = useState(initialTab || 'vehicles');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [fuel, setFuel] = useState([]);
  const [maint, setMaint] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newVeh, setNewVeh] = useState({ bienKiemSoat: '', loaiXe: '', soCho: 7, loaiNhienLieu: 'Xăng RON 95', dinhMuc: 9.5, maThietBiIoT: '', hanDangKiem: '2027-06-01' });

  async function load() {
    const [v, d, f, m] = await Promise.all([
      apiFetch('/vehicles'),
      apiFetch('/drivers'),
      apiFetch('/fuel'),
      apiFetch('/maintenance'),
    ]);
    setVehicles(v);
    setDrivers(d);
    setFuel(f);
    setMaint(m);
  }

  useEffect(() => {
    load();
  }, []);

  async function addVehicle(e) {
    e.preventDefault();
    await apiFetch('/vehicles', { method: 'POST', body: JSON.stringify(newVeh) });
    setShowAdd(false);
    setNewVeh({ bienKiemSoat: '', loaiXe: '', soCho: 7, loaiNhienLieu: 'Xăng RON 95', dinhMuc: 9.5, maThietBiIoT: '', hanDangKiem: '2027-06-01' });
    load();
  }

  const tabs = [
    { id: 'vehicles', label: `Phương tiện (${vehicles.length})` },
    { id: 'drivers', label: `Lái xe (${drivers.length})` },
    { id: 'fuel', label: `Đối soát nhiên liệu (${fuel.length})` },
    { id: 'maint', label: `Bảo dưỡng (${maint.length})` },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 sm:px-6 border-b border-[#DCE6F2] flex items-center justify-between gap-2 bg-white shrink-0">
        <h2 className="text-[16px] sm:text-[19px] font-semibold text-[#1B2420] truncate">Quản lý Phương tiện, Lái xe & Xăng dầu</h2>
        {tab === 'vehicles' && (
          <button
            onClick={() => setShowAdd((s) => !s)}
            className="h-9 px-3 sm:px-3.5 rounded-md bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[12.5px] sm:text-[13px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm xe</span>
          </button>
        )}
      </div>

      {/* Horizontal underlined sub-tabs mirroring reference UI */}
      <div className="px-4 sm:px-6 border-b border-[#DCE6F2] flex gap-5 bg-white shrink-0 overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`py-3 text-[13.5px] border-b-2 whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'border-[#1D5B9B] text-[#164B82] font-semibold'
                : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
        {showAdd && tab === 'vehicles' && (
          <form onSubmit={addVehicle} className="bg-white border border-[#D4E3F3] rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px]">
            <input required placeholder="Biển kiểm soát (vd: 80A-123.45)" value={newVeh.bienKiemSoat} onChange={(e) => setNewVeh({ ...newVeh, bienKiemSoat: e.target.value })} className="h-9 px-3 rounded border border-[#D5DDD9]" />
            <input required placeholder="Loại xe (vd: Toyota Innova)" value={newVeh.loaiXe} onChange={(e) => setNewVeh({ ...newVeh, loaiXe: e.target.value })} className="h-9 px-3 rounded border border-[#D5DDD9]" />
            <input type="number" placeholder="Số chỗ" value={newVeh.soCho} onChange={(e) => setNewVeh({ ...newVeh, soCho: Number(e.target.value) })} className="h-9 px-3 rounded border border-[#D5DDD9]" />
            <input placeholder="Thiết bị GPS (vd: ESP32-GPS-17)" value={newVeh.maThietBiIoT} onChange={(e) => setNewVeh({ ...newVeh, maThietBiIoT: e.target.value })} className="h-9 px-3 rounded border border-[#D5DDD9]" />
            <button type="submit" className="h-9 px-4 rounded bg-[#1D5B9B] text-white font-medium cursor-pointer">Lưu phương tiện</button>
          </form>
        )}

        {tab === 'vehicles' && (
          <>
            <div className="md:hidden space-y-2.5">
              {vehicles.map((v, idx) => (
                <MobileAccordionCard
                  key={v.ma_xe}
                  defaultOpen={idx === 0}
                  title={v.bien_kiem_soat}
                  badge={<StatusText status={v.trang_thai} note={v.che_do_ky_thuat} />}
                  subtitle={`${v.loai_xe} · ${v.so_cho} chỗ`}
                  fields={[
                    { label: 'Loại xe & Số chỗ', value: `${v.loai_xe} (${v.so_cho} chỗ)` },
                    { label: 'Nhiên liệu & Định mức', value: `${v.loai_nhien_lieu} · ${v.dinh_muc}L/100km` },
                    { label: 'Thiết bị GPS', value: v.ma_thiet_bi_iot || 'Chưa gắn', highlight: true },
                    { label: 'Hạn đăng kiểm', value: v.han_dang_kiem || '—' },
                    { label: 'ODO hiện tại', value: `${Number(v.so_km_hien_tai || 0).toLocaleString('vi-VN')} km`, highlight: true },
                    { label: 'Chế độ kỹ thuật', value: v.che_do_ky_thuat || 'Bình thường' },
                  ]}
                />
              ))}
            </div>
            <div className="hidden md:block border border-[#DCE6F2] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Biển kiểm soát</th>
                    <th className="py-2.5 px-4">Loại xe · Số chỗ</th>
                    <th className="py-2.5 px-4">Nhiên liệu · Định mức</th>
                    <th className="py-2.5 px-4">Thiết bị GPS</th>
                    <th className="py-2.5 px-4">Hạn đăng kiểm</th>
                    <th className="py-2.5 px-4">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {vehicles.map((v) => (
                    <tr key={v.ma_xe} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold text-[#164B82]">{v.bien_kiem_soat}</td>
                      <td className="py-3 px-4">{v.loai_xe} · {v.so_cho} chỗ</td>
                      <td className="py-3 px-4">{v.loai_nhien_lieu} ({v.dinh_muc}L/100km)</td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#5E6B64]">{v.ma_thiet_bi_iot || '—'}</td>
                      <td className="py-3 px-4">{v.han_dang_kiem}</td>
                      <td className="py-3 px-4">
                        <StatusText status={v.trang_thai} note={v.che_do_ky_thuat} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'drivers' && (
          <>
            <div className="md:hidden space-y-2.5">
              {drivers.map((d, idx) => (
                <MobileAccordionCard
                  key={d.ma_lai_xe}
                  defaultOpen={idx === 0}
                  title={d.ho_ten}
                  badge={<StatusText status={d.trang_thai} />}
                  subtitle={`GPLX Hạng ${d.hang_gplx} · SĐT: ${d.so_dien_thoai}`}
                  fields={[
                    { label: 'Số điện thoại', value: d.so_dien_thoai, highlight: true },
                    { label: 'Hạng GPLX', value: `Hạng ${d.hang_gplx}` },
                    { label: 'Hạn GPLX', value: d.han_gplx },
                    { label: 'Trạng thái', value: <StatusText status={d.trang_thai} /> },
                  ]}
                />
              ))}
            </div>
            <div className="hidden md:block border border-[#DCE6F2] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Họ tên lái xe</th>
                    <th className="py-2.5 px-4">Số điện thoại</th>
                    <th className="py-2.5 px-4">Hạng GPLX</th>
                    <th className="py-2.5 px-4">Hạn GPLX</th>
                    <th className="py-2.5 px-4">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {drivers.map((d) => (
                    <tr key={d.ma_lai_xe} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold">{d.ho_ten}</td>
                      <td className="py-3 px-4">{d.so_dien_thoai}</td>
                      <td className="py-3 px-4">Hạng {d.hang_gplx}</td>
                      <td className="py-3 px-4">{d.han_gplx}</td>
                      <td className="py-3 px-4"><StatusText status={d.trang_thai} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'fuel' && (
          <>
            <div className="md:hidden space-y-2.5">
              {fuel.map((f, idx) => (
                <MobileAccordionCard
                  key={f.ma_cap}
                  defaultOpen={idx === 0}
                  title={`${f.bien_kiem_soat} · ${f.ngay_do}`}
                  badge={
                    <span className={`text-[12px] font-bold ${f.chenh_lech_pct > 15 ? 'text-[#B84A39]' : 'text-[#2B7A4B]'}`}>
                      {f.chenh_lech_pct > 0 ? `+${f.chenh_lech_pct}%` : `${f.chenh_lech_pct}%`}
                    </span>
                  }
                  subtitle={`${f.so_lit}L · ${Number(f.thanh_tien).toLocaleString('vi-VN')} đ`}
                  fields={[
                    { label: 'Ngày đổ', value: f.ngay_do },
                    { label: 'Biển kiểm soát', value: f.bien_kiem_soat, highlight: true },
                    { label: 'Thực đổ / Định mức', value: `${f.so_lit}L / ${f.dinh_muc_du_kien}L` },
                    { label: 'Thành tiền', value: `${Number(f.thanh_tien).toLocaleString('vi-VN')} đ`, highlight: true },
                    { label: 'Ghi chú', value: f.ghi_chu || 'Không có', span2: true },
                  ]}
                />
              ))}
            </div>
            <div className="hidden md:block border border-[#DCE6F2] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Ngày đổ</th>
                    <th className="py-2.5 px-4">Biển số</th>
                    <th className="py-2.5 px-4">Thực đổ / Định mức</th>
                    <th className="py-2.5 px-4">Thành tiền</th>
                    <th className="py-2.5 px-4">Chênh lệch</th>
                    <th className="py-2.5 px-4">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {fuel.map((f) => (
                    <tr key={f.ma_cap} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4">{f.ngay_do}</td>
                      <td className="py-3 px-4 font-semibold">{f.bien_kiem_soat}</td>
                      <td className="py-3 px-4">{f.so_lit}L / {f.dinh_muc_du_kien}L</td>
                      <td className="py-3 px-4">{Number(f.thanh_tien).toLocaleString('vi-VN')} đ</td>
                      <td className={`py-3 px-4 font-semibold ${f.chenh_lech_pct > 15 ? 'text-[#B84A39]' : 'text-[#2B7A4B]'}`}>
                        {f.chenh_lech_pct > 0 ? `+${f.chenh_lech_pct}%` : `${f.chenh_lech_pct}%`}
                      </td>
                      <td className="py-3 px-4 text-[#5E6B64]">{f.ghi_chu}</td>
                    </tr>
                  ))}
                </tbody>
                {fuel.length > 0 && (
                  <tfoot>
                    <tr className="bg-[#EAF2FB] text-[#1B2420] font-semibold border-t border-[#D4E3F3]">
                      <td colSpan={2} className="py-2.5 px-4">
                        Tổng cộng · {fuel.length} lượt cấp
                      </td>
                      <td className="py-2.5 px-4">
                        {fuel.reduce((s, f) => s + Number(f.so_lit || 0), 0).toFixed(1)}L /{' '}
                        {fuel.reduce((s, f) => s + Number(f.dinh_muc_du_kien || 0), 0).toFixed(1)}L
                      </td>
                      <td className="py-2.5 px-4">
                        {fuel.reduce((s, f) => s + Number(f.thanh_tien || 0), 0).toLocaleString('vi-VN')} đ
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </>
        )}

        {tab === 'maint' && (
          <>
            <div className="md:hidden space-y-2.5">
              {maint.map((m, idx) => (
                <MobileAccordionCard
                  key={m.ma_bao_duong}
                  defaultOpen={idx === 0}
                  title={`${m.bien_kiem_soat} · ${m.loai_hang_muc}`}
                  subtitle={`${m.ngay_lam} · ${Number(m.chi_phi).toLocaleString('vi-VN')} đ`}
                  fields={[
                    { label: 'Biển kiểm soát', value: m.bien_kiem_soat, highlight: true },
                    { label: 'Hạng mục', value: m.loai_hang_muc },
                    { label: 'Ngày thực hiện', value: m.ngay_lam },
                    { label: 'Chi phí', value: `${Number(m.chi_phi).toLocaleString('vi-VN')} đ`, highlight: true },
                    { label: 'Hạn lần tới', value: m.han_lan_toi },
                    { label: 'Nội dung chi tiết', value: m.noi_dung, span2: true },
                  ]}
                />
              ))}
            </div>
            <div className="hidden md:block border border-[#DCE6F2] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Biển số</th>
                    <th className="py-2.5 px-4">Hạng mục</th>
                    <th className="py-2.5 px-4">Ngày làm</th>
                    <th className="py-2.5 px-4">Nội dung</th>
                    <th className="py-2.5 px-4">Chi phí</th>
                    <th className="py-2.5 px-4">Hạn lần tới</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {maint.map((m) => (
                    <tr key={m.ma_bao_duong} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold">{m.bien_kiem_soat}</td>
                      <td className="py-3 px-4">{m.loai_hang_muc}</td>
                      <td className="py-3 px-4">{m.ngay_lam}</td>
                      <td className="py-3 px-4">{m.noi_dung}</td>
                      <td className="py-3 px-4">{Number(m.chi_phi).toLocaleString('vi-VN')} đ</td>
                      <td className="py-3 px-4">{m.han_lan_toi}</td>
                    </tr>
                  ))}
                </tbody>
                {maint.length > 0 && (
                  <tfoot>
                    <tr className="bg-[#EAF2FB] text-[#1B2420] font-semibold border-t border-[#D4E3F3]">
                      <td colSpan={4} className="py-2.5 px-4">
                        Tổng chi phí bảo dưỡng · {maint.length} đợt
                      </td>
                      <td className="py-2.5 px-4">
                        {maint.reduce((s, m) => s + Number(m.chi_phi || 0), 0).toLocaleString('vi-VN')} đ
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

