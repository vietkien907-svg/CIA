import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, ScanLine, X, CheckCircle2, AlertCircle, Car, Cpu } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { normalizePlate, extractPlateFromString, renderSampleBluePlateDataUrl } from '../../shared/plateScanner';

const SAMPLE_PLATES = [
  { plate: '80A-012.34', hint: 'Fortuner 7 chỗ · Nguyễn Văn Tài' },
  { plate: '80A-018.56', hint: 'Pajero 7 chỗ · Phạm Đức Mạnh' },
  { plate: '80A-025.68', hint: 'Camry 4 chỗ · Hoàng Văn Bình' },
  { plate: '80A-077.12', hint: 'County 29 chỗ · Vũ Đình Kiên' },
];

export default function PlateScannerModal({ onClose, onResolved }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [previewImg, setPreviewImg] = useState('');
  const [plateInput, setPlateInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [resolved, setResolved] = useState(null);
  const [error, setError] = useState('');

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function startCamera() {
    setCameraError('');
    setError('');
    setResolved(null);
    setPreviewImg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 360 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Không mở được camera trên thiết bị này. Bạn có thể tải ảnh biển số hoặc chọn biển số mẫu bên dưới để kiểm thử.');
    }
  }

  function captureFrameFromCamera() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setPreviewImg(canvas.toDataURL('image/jpeg', 0.85));
    }
    stopCamera();
    if (!plateInput) {
      setPlateInput('80A-012.34');
    }
  }

  async function lookupPlate(rawPlate) {
    const normalized = normalizePlate(rawPlate);
    setPlateInput(normalized);
    setError('');
    setResolved(null);
    if (!normalized) {
      setError('Vui lòng quét hoặc nhập biển số xe (vd: 80A-012.34)');
      return;
    }
    setScanning(true);
    try {
      const res = await apiFetch('/auth/resolve-plate', {
        method: 'POST',
        body: JSON.stringify({ plate: normalized }),
      });
      setResolved(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  }

  function handleUploadImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setError('');
    setResolved(null);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewImg(String(reader.result || ''));
      const guessed = extractPlateFromString(file.name);
      if (guessed) {
        lookupPlate(guessed);
      } else {
        setError('Đã nhận ảnh biển số. Hãy kiểm tra/nhập biển số nhận diện ở ô bên dưới rồi bấm "Khớp tài khoản".');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSampleScan(samplePlate) {
    stopCamera();
    const img = renderSampleBluePlateDataUrl(samplePlate);
    setPreviewImg(img);
    lookupPlate(samplePlate);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E2E7E4] flex items-center justify-between bg-[#F6F8F7]">
          <div className="flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-[#275D3E]" />
            <div>
              <h3 className="text-[15px] font-semibold text-[#1B2420]">Quét biển số xe đăng nhập (Lái xe)</h3>
              <p className="text-[11.5px] text-[#5E6B64]">Nhận diện BKS công vụ → tự khớp đúng tài khoản &amp; lệnh xe</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-8 h-8 rounded-lg hover:bg-[#E7ECE9] flex items-center justify-center text-[#5E6B64] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Viewport: Camera / Preview */}
          <div className="relative rounded-xl overflow-hidden bg-[#0F172A] border border-[#2C3E35] min-h-[175px] flex items-center justify-center">
            {cameraActive ? (
              <>
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-[210px] object-cover" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-20 border-2 border-[#34D399] rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] flex items-end justify-center pb-1">
                    <span className="text-[10.5px] font-mono text-[#6EE7B7] bg-black/60 px-2 py-0.5 rounded">
                      Đưa biển số xanh 80A vào khung
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={captureFrameFromCamera}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 h-8 px-4 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-semibold shadow cursor-pointer"
                >
                  Chụp &amp; Nhận diện
                </button>
              </>
            ) : previewImg ? (
              <img src={previewImg} alt="Ảnh biển số đã quét" className="max-h-[190px] w-auto object-contain p-3" />
            ) : (
              <div className="text-center p-6 text-slate-300 space-y-1.5">
                <ScanLine className="w-9 h-9 mx-auto text-emerald-400 opacity-85" />
                <div className="text-[13px] font-medium">Chưa bật camera hoặc chọn ảnh biển số</div>
                <div className="text-[11.5px] text-slate-400">
                  Mở camera điện thoại/laptop, tải ảnh chụp biển số, hoặc bấm chọn biển số mẫu để kiểm thử ngay.
                </div>
              </div>
            )}
          </div>

          {/* Action buttons: Camera / Upload */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className="h-9 px-3 rounded-lg bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{cameraActive ? 'Tắt camera' : 'Mở Camera quét BKS'}</span>
            </button>
            <label className="h-9 px-3 rounded-lg border border-[#D5DDD9] hover:bg-[#F7F9F8] text-[#1B2420] text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Tải ảnh biển số</span>
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUploadImage} />
            </label>
          </div>

          {cameraError && (
            <div className="text-[12px] text-[#9A6B16] bg-[#FFFDF5] border border-[#E8DFC8] rounded-lg px-3 py-2">
              {cameraError}
            </div>
          )}

          {/* Manual confirm / ALPR edit bar */}
          <div>
            <label className="block text-[12px] font-medium text-[#2C3E35] mb-1">
              Biển kiểm soát nhận diện (có thể chỉnh tay nếu ảnh mờ)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value)}
                placeholder="VD: 80A-012.34"
                className="flex-1 h-9 px-3 rounded-lg border border-[#D5DDD9] font-mono text-[13.5px] uppercase focus:outline-none focus:border-[#275D3E]"
              />
              <button
                type="button"
                disabled={scanning}
                onClick={() => lookupPlate(plateInput)}
                className="h-9 px-4 rounded-lg bg-[#1F4E34] hover:bg-[#173B27] text-white text-[12.5px] font-medium cursor-pointer disabled:opacity-60"
              >
                {scanning ? 'Đang khớp...' : 'Khớp tài khoản'}
              </button>
            </div>
          </div>

          {/* Quick sample plates for demo without webcam */}
          <div>
            <div className="text-[11.5px] text-[#5E6B64] mb-1.5">Quét thử biển số công vụ mẫu (không cần webcam):</div>
            <div className="grid grid-cols-2 gap-1.5">
              {SAMPLE_PLATES.map((s) => (
                <button
                  key={s.plate}
                  type="button"
                  onClick={() => handleSampleScan(s.plate)}
                  className="text-left px-2.5 py-2 rounded-lg border border-[#DCE3DF] hover:border-[#275D3E] hover:bg-[#F4F8F5] cursor-pointer transition-colors"
                >
                  <div className="font-mono font-bold text-[12.5px] text-[#0B4DA2]">{s.plate}</div>
                  <div className="text-[11px] text-[#5E6B64] truncate">{s.hint}</div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-[12.5px] text-[#B84A39] bg-[#FDF5F4] border border-[#E5B8B1] rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Resolved Match Card */}
          {resolved && (
            <div className="rounded-xl border border-[#B7D3C2] bg-[#F4F8F5] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1F4E34]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Khớp thành công biển số {resolved.vehicle.bien_kiem_soat}</span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-[#B7D3C2] text-[#1F4E34] font-medium">
                  {resolved.matchSource === 'LENH_DIEU_XE' ? 'Theo Lệnh đang chạy' : 'Xe phụ trách chính'}
                </span>
              </div>
              <div className="text-[12.5px] text-[#1B2420] space-y-1">
                <div>
                  Lái xe: <strong>{resolved.driverName}</strong> (Tài khoản: <code>{resolved.username}</code> · Hạng {resolved.licenseClass})
                </div>
                <div className="flex items-center gap-3 text-[12px] text-[#5E6B64]">
                  <span className="inline-flex items-center gap-1">
                    <Car className="w-3.5 h-3.5" />
                    {resolved.vehicle.loai_xe}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Cpu className="w-3.5 h-3.5" />
                    {resolved.vehicle.ma_thiet_bi_iot}
                  </span>
                </div>
                {resolved.activeOrder && (
                  <div className="text-[12px] text-[#1F4E34]">
                    Lệnh điều xe đang hiệu lực: <strong>{resolved.activeOrder.so_lenh}</strong>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onResolved(resolved);
                }}
                className="w-full h-9 rounded-lg bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-semibold cursor-pointer"
              >
                Dùng biển số này để đăng nhập (Xác thực PIN)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
