import flyerMekanik from '../../../assets/lpk/flyer-mekanik.jpg';
import flyerTeknisiAc from '../../../assets/lpk/flyer-teknisi-ac.jpg';
import fotoBersama from '../../../assets/lpk/foto-bersama.jpg';
import pemasanganCvt from '../../../assets/lpk/pemasangan-cvt.jpg';
import pesertaUjian5 from '../../../assets/lpk/peserta-ujian-5.jpg';
import pesertaUjian from '../../../assets/lpk/peserta-ujian.jpg';

export { fotoBersama, pesertaUjian5, pemasanganCvt };

export const COLLAGE_FALLBACK = [fotoBersama, pesertaUjian5, pemasanganCvt];
export const PROGRAM_FLYER_POOL = [
  flyerTeknisiAc,
  flyerMekanik,
  pemasanganCvt,
  pesertaUjian5,
  pesertaUjian,
  fotoBersama,
];

export const DEFAULT_LPK_DRIVE_URL =
  'https://drive.google.com/drive/folders/1D1cKygHbotpmwS_N8OvRy99zWUtRERxh';

export function isProgramRegistrationOpen(prog) {
  const raw =
    prog?.is_open !== undefined
      ? prog.is_open
      : prog?.isOpen !== undefined
        ? prog.isOpen
        : true;

  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw !== 0;
  const normalized = String(raw).trim().toLowerCase();
  return !(
    normalized === 'false' ||
    normalized === '0' ||
    normalized === 'off' ||
    normalized === 'no' ||
    normalized === 'closed'
  );
}
