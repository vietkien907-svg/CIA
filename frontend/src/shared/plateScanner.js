// Tiện ích chuẩn hóa & nhận diện Biển kiểm soát công vụ (ALPR) cho đăng nhập Lái xe

export function normalizePlate(raw = '') {
  const clean = String(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  // Khớp chuẩn biển 5 số Việt Nam: 80A01234 -> 80A-012.34
  const m5 = clean.match(/^(\d{2}[A-Z]{1,2})(\d{3})(\d{2})$/);
  if (m5) return `${m5[1]}-${m5[2]}.${m5[3]}`;
  // Khớp biển 4 số: 80A1234 -> 80A-1234
  const m4 = clean.match(/^(\d{2}[A-Z]{1,2})(\d{4})$/);
  if (m4) return `${m4[1]}-${m4[2]}`;
  return String(raw).trim().toUpperCase();
}

export function extractPlateFromString(text = '') {
  const upper = String(text).toUpperCase();
  const match = upper.match(/\d{2}[A-Z]{1,2}[\s.-]?\d{3}[\s.-]?\d{2}/);
  if (match) return normalizePlate(match[0]);
  const match4 = upper.match(/\d{2}[A-Z]{1,2}[\s.-]?\d{4}/);
  if (match4) return normalizePlate(match4[0]);
  return '';
}

// Tạo dữ liệu ảnh biển số xanh công vụ (80A) để mô phỏng trực quan khung quét khi không có webcam
export function renderSampleBluePlateDataUrl(plateText) {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#0B4DA2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 56px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(normalizePlate(plateText), canvas.width / 2, canvas.height / 2 + 2);

  return canvas.toDataURL('image/png');
}
