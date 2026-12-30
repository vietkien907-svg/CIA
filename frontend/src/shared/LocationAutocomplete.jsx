import React, { useEffect, useRef, useState } from 'react';
import { MapPin, ExternalLink, Loader2 } from 'lucide-react';

const PRESET_LOCATIONS = [
  'Học viện Kỹ thuật và Công nghệ An ninh, Từ Sơn, Bắc Ninh',
  'Bộ Công an, 47 Phạm Văn Đồng, Cầu Giấy, Hà Nội',
  'Bộ Công an, 44 Yết Kiêu, Hoàn Kiếm, Hà Nội',
  'Công an tỉnh Bắc Ninh, TP Bắc Ninh',
  'Công an TP Hà Nội, 87 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội',
  'Công an tỉnh Hải Dương, TP Hải Dương',
  'Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội',
  'Đại học Bách khoa Hà Nội, Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội',
  'Sân bay Quốc tế Nội Bài, Sóc Sơn, Hà Nội',
  'Bệnh viện 19-8 Bộ Công an, Mai Dịch, Cầu Giấy, Hà Nội',
];

export function buildGoogleMapsEmbedUrl(query) {
  const q = encodeURIComponent((query || 'Học viện Kỹ thuật và Công nghệ An ninh, Bắc Ninh').trim());
  return `https://maps.google.com/maps?q=${q}&hl=vi&z=14&output=embed`;
}

export function buildGoogleMapsDirectionsUrl(origin, destination) {
  const o = encodeURIComponent((origin || 'Học viện Kỹ thuật và Công nghệ An ninh, Bắc Ninh').trim());
  const d = encodeURIComponent((destination || '').trim());
  return `https://www.google.com/maps/dir/?api=1&origin=${o}&destination=${d}&travelmode=driving`;
}

export default function LocationAutocomplete({
  value,
  onChange,
  placeholder = 'Nhập địa chỉ, cơ quan, tỉnh/thành...',
  required = false,
}) {
  const [open, setOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = (value || '').trim();
    if (!open || q.length < 3) {
      setRemoteResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=5&accept-language=vi&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setRemoteResults(
            (Array.isArray(data) ? data : []).map((item) => ({
              label: item.display_name,
              lat: item.lat,
              lon: item.lon,
            }))
          );
        }
      } catch {
        // ignore abort or offline errors
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  const localMatches = PRESET_LOCATIONS.filter((loc) => {
    const q = (value || '').trim().toLowerCase();
    return !q || loc.toLowerCase().includes(q);
  }).slice(0, 5);

  const combined = [
    ...localMatches.map((label) => ({ label, source: 'Gợi ý nhanh' })),
    ...remoteResults
      .filter((r) => !localMatches.some((l) => l.toLowerCase() === r.label.toLowerCase()))
      .map((r) => ({ label: r.label, source: 'Bản đồ VN' })),
  ].slice(0, 7);

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <MapPin className="w-3.5 h-3.5 text-[#1D5B9B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          required={required}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full h-9 pl-8 pr-8 rounded-md border border-[#D5DDD9] text-[13px] focus:outline-none focus:border-[#1D5B9B]"
        />
        {loading && (
          <Loader2 className="w-3.5 h-3.5 text-[#5E6B64] animate-spin absolute right-2.5 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {open && combined.length > 0 && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-[#D4E3F3] rounded-lg shadow-sm overflow-hidden max-h-56 overflow-y-auto">
          {combined.map((item, idx) => (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              onClick={() => {
                onChange(item.label);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 hover:bg-[#F4F8FC] flex items-start justify-between gap-2 text-[12.5px] border-b last:border-b-0 border-[#EDF1EE] cursor-pointer"
            >
              <span className="flex items-start gap-1.5 text-[#1B2420] min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#1D5B9B] shrink-0 mt-0.5" />
                <span className="line-clamp-2">{item.label}</span>
              </span>
              <span className="text-[10.5px] text-[#5E6B64] shrink-0 whitespace-nowrap">{item.source}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function GoogleMapPreview({ destination, origin = 'Học viện Kỹ thuật và Công nghệ An ninh, Bắc Ninh' }) {
  const query = (destination || '').includes('->')
    ? destination.split('->').pop().trim()
    : (destination || '').trim();

  if (!query) return null;

  return (
    <div className="border border-[#D4E3F3] rounded-lg overflow-hidden bg-[#F4F8FC]">
      <div className="px-3.5 py-2 bg-[#EAF2FB] border-b border-[#D4E3F3] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <span className="font-medium text-[#164B82] flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Vị trí trên Google Maps: {query}</span>
        </span>
        <a
          href={buildGoogleMapsDirectionsUrl(origin, query)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[#1D5B9B] hover:underline font-medium shrink-0"
        >
          <span>Mở chỉ đường Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      <iframe
        title="Google Maps địa điểm công tác"
        src={buildGoogleMapsEmbedUrl(query)}
        className="w-full h-[220px] border-0 bg-white"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
