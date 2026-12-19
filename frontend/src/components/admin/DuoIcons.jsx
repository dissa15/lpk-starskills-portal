/* oxlint-disable react/only-export-components -- semua ekspor adalah komponen ikon dari pembungkus duo() */
/**
 * Ikon admin: Phosphor Icons weight "duotone".
 * Warna garis = currentColor; warna isian bisa diatur lewat CSS var --duo-fill
 * (lihat .duo-icon di index.css). Nama ekspor lama (gaya lucide) tetap dipertahankan
 * agar halaman admin cukup mengganti path import.
 */
import {
  ArrowClockwise,
  ArrowLeft as PhArrowLeft,
  ArrowRight as PhArrowRight,
  ArrowSquareOut,
  Briefcase,
  Buildings,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChatCircleDots,
  CheckCircle,
  EnvelopeSimple,
  Eye as PhEye,
  EyeSlash,
  FileText as PhFileText,
  House,
  Image as PhImage,
  Info as PhInfo,
  LinkSimple,
  List as PhList,
  ListBullets,
  ListNumbers,
  Lock as PhLock,
  MagnifyingGlass,
  Moon,
  Newspaper,
  PencilSimple,
  Phone,
  Plus as PhPlus,
  Pulse,
  Quotes,
  SidebarSimple,
  SignOut,
  Sparkle,
  SquaresFour,
  Sun,
  TextB,
  TextItalic,
  TextUnderline,
  Trash,
  UploadSimple,
  UserGear,
  Users,
  Warning,
  X as PhX,
} from '@phosphor-icons/react';

function duo(PhIcon, displayName) {
  function DuoIcon({ className = 'h-5 w-5', ...props }) {
    return (
      <PhIcon
        weight="duotone"
        aria-hidden="true"
        focusable="false"
        className={`duo-icon ${className}`}
        {...props}
      />
    );
  }
  DuoIcon.displayName = displayName;
  return DuoIcon;
}

// ===== Layout & dashboard =====
export const IconDashboard = duo(SquaresFour, 'IconDashboard');
export const IconHome = duo(House, 'IconHome');
export const IconBuilding = duo(Buildings, 'IconBuilding');
export const IconBriefcase = duo(Briefcase, 'IconBriefcase');
export const IconUsers = duo(Users, 'IconUsers');
export const IconDocument = duo(PhFileText, 'IconDocument');
export const IconNewspaper = duo(Newspaper, 'IconNewspaper');
export const IconChatDots = duo(ChatCircleDots, 'IconChatDots');
export const IconSparkle = duo(Sparkle, 'IconSparkle');
export const IconPhone = duo(Phone, 'IconPhone');
export const IconCalendar = duo(CalendarBlank, 'IconCalendar');
export const IconSearch = duo(MagnifyingGlass, 'IconSearch');
export const IconSun = duo(Sun, 'IconSun');
export const IconMoon = duo(Moon, 'IconMoon');
export const IconExternal = duo(ArrowSquareOut, 'IconExternal');
export const IconLogout = duo(SignOut, 'IconLogout');
export const IconMenu = duo(PhList, 'IconMenu');
export const IconClose = duo(PhX, 'IconClose');
export const IconPlus = duo(PhPlus, 'IconPlus');
export const IconArrowRight = duo(PhArrowRight, 'IconArrowRight');

const SidebarDuo = duo(SidebarSimple, 'SidebarDuo');
// collapsed = sidebar sedang diciutkan (ikon dicerminkan)
export const IconPanel = ({ collapsed, ...props }) => <SidebarDuo mirrored={collapsed} {...props} />;

// ===== Nama lama (gaya lucide) untuk halaman-halaman admin =====
export const Activity = duo(Pulse, 'Activity');
export const AlertTriangle = duo(Warning, 'AlertTriangle');
export const ArrowLeft = duo(PhArrowLeft, 'ArrowLeft');
export const ArrowRight = duo(PhArrowRight, 'ArrowRight');
export const Bold = duo(TextB, 'Bold');
export const CheckCircle2 = duo(CheckCircle, 'CheckCircle2');
export const ChevronLeft = duo(CaretLeft, 'ChevronLeft');
export const ChevronRight = duo(CaretRight, 'ChevronRight');
export const ExternalLink = duo(ArrowSquareOut, 'ExternalLink');
export const Eye = duo(PhEye, 'Eye');
export const EyeOff = duo(EyeSlash, 'EyeOff');
export const Image = duo(PhImage, 'Image');
export const Info = duo(PhInfo, 'Info');
export const Italic = duo(TextItalic, 'Italic');
export const Link2 = duo(LinkSimple, 'Link2');
export const List = duo(ListBullets, 'List');
export const ListOrdered = duo(ListNumbers, 'ListOrdered');
export const Lock = duo(PhLock, 'Lock');
export const Mail = duo(EnvelopeSimple, 'Mail');
export const Pencil = duo(PencilSimple, 'Pencil');
export const Plus = duo(PhPlus, 'Plus');
export const Quote = duo(Quotes, 'Quote');
export const RefreshCw = duo(ArrowClockwise, 'RefreshCw');
export const Sparkles = duo(Sparkle, 'Sparkles');
export const Trash2 = duo(Trash, 'Trash2');
export const Underline = duo(TextUnderline, 'Underline');
export const Upload = duo(UploadSimple, 'Upload');
export const UserCog = duo(UserGear, 'UserCog');
export const X = duo(PhX, 'X');
