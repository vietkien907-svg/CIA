const BG_STORAGE_KEY = 't07_campus_bg_config_v1';

export const DEFAULT_CAMPUS_BACKGROUNDS = [
  { id: 'campus-1', label: 'Sân cỏ & Nhà điều hành T07', url: '/bg-hoc-vien.jpg', builtin: true },
  { id: 'campus-2', label: 'Toàn cảnh Học viện từ trên cao', url: '/bg-hoc-vien-2.jpg', builtin: true },
];

export const DEFAULT_BG_CONFIG = {
  autoRotate: true,
  intervalSec: 30,
  overlayPct: 84,
  customImages: [], // [{ id, label, url }]
};

export function loadCampusBgConfig() {
  try {
    const raw = localStorage.getItem(BG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_BG_CONFIG,
        ...parsed,
        customImages: Array.isArray(parsed.customImages) ? parsed.customImages : [],
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_BG_CONFIG;
}

export function saveCampusBgConfig(cfg) {
  try {
    localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(cfg));
    window.dispatchEvent(new Event('t07-bg-updated'));
  } catch {
    // ignore quota error
  }
}

export function getAllCampusBackgrounds(cfg) {
  const safe = cfg || loadCampusBgConfig();
  return [...DEFAULT_CAMPUS_BACKGROUNDS, ...(safe.customImages || [])];
}
