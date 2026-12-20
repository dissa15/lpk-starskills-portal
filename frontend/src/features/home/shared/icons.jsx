/* oxlint-disable react/only-export-components -- semua ekspor adalah komponen ikon dari pembungkus duo() */
/**
 * Ikon duotone membulat (Phosphor weight "duotone") untuk website publik versi mobile,
 * gaya sama dengan sidebar admin. Warna garis = currentColor; isian = var(--duo-fill).
 */
import {
  ArrowRight,
  ArrowSquareOut,
  BookOpenText,
  Briefcase,
  CalendarBlank,
  CaretDown,
  CaretRight,
  CaretUp,
  ChatCircleDots,
  EnvelopeSimple,
  GraduationCap,
  House,
  InstagramLogo,
  MapPin,
  Newspaper,
  Phone,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react';

function duo(PhIcon, displayName) {
  function DuoIcon({ className = 'h-5 w-5', weight = 'duotone', ...props }) {
    return (
      <PhIcon weight={weight} aria-hidden="true" focusable="false" className={`duo-icon ${className}`} {...props} />
    );
  }
  DuoIcon.displayName = displayName;
  return DuoIcon;
}

export const IconProfil = duo(House, 'IconProfil');
export const IconProgram = duo(Briefcase, 'IconProgram');
export const IconBerita = duo(Newspaper, 'IconBerita');
export const IconArtikel = duo(BookOpenText, 'IconArtikel');
export const IconTestimoni = duo(ChatCircleDots, 'IconTestimoni');
export const IconKontak = duo(Phone, 'IconKontak');
export const IconToga = duo(GraduationCap, 'IconToga');
export const IconArrowRight = duo(ArrowRight, 'IconArrowRight');
export const IconCaretRight = duo(CaretRight, 'IconCaretRight');
export const IconCaretDown = duo(CaretDown, 'IconCaretDown');
export const IconCaretUp = duo(CaretUp, 'IconCaretUp');
export const IconClose = duo(X, 'IconClose');
export const IconCalendar = duo(CalendarBlank, 'IconCalendar');
export const IconExternal = duo(ArrowSquareOut, 'IconExternal');
export const IconInstagram = duo(InstagramLogo, 'IconInstagram');
export const IconWhatsapp = duo(WhatsappLogo, 'IconWhatsapp');
export const IconMapPin = duo(MapPin, 'IconMapPin');
export const IconMail = duo(EnvelopeSimple, 'IconMail');
