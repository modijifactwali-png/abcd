import {
  Image,
  FileText,
  Calculator,
  Type,
  Code2,
  Wrench,
  Minimize2,
  Maximize2,
  RefreshCw,
  Crop,
  Files,
  Scissors,
  FileImage,
  Percent,
  CalendarDays,
  Tag,
  AlignLeft,
  CaseSensitive,
  Repeat,
  Braces,
  Binary,
  QrCode,
  KeyRound,
  ArrowLeftRight,
  Palette,
  Link2,
  Video,
  Info,
  Stamp,
  FileDown,
  FileOutput,
  RotateCw,
  ArrowUpDown,
  Lock,
  Unlock,
  Hash,
  Eye,
  FileCode,
  Scale,
  Landmark,
  TrendingUp,
  Receipt,
  Wallet,
  Clock,
  Sigma,
  ListFilter,
  Eraser,
  ArrowDownAZ,
  FlipHorizontal,
  Replace,
  Link,
  FileType,
  Shuffle,
  GitCompare,
  ListOrdered,
  BookOpen,
  CheckCircle2,
  Minimize,
  Fingerprint,
  ShieldCheck,
  Timer,
  Regex,
  KeySquare,
  Layout,
  SwatchBook,
  Globe,
  Dices,
  UserCheck,
  Gauge,
  Keyboard,
  Hourglass,
  Share2,
  Youtube,
  Instagram,
  BarChart3,
  Sparkles,
  MessageSquare,
  Download,
  Music,
  Film,
  Clapperboard,
  Bookmark,
  Tv,
  Headphones,
  VolumeX,
  Wand2,
  SlidersHorizontal,
  type LucideProps,
} from 'lucide-react';
import type { CategoryId } from '../data/toolsCatalog';
import {
  CATEGORY_THEMES,
  getToolEmblemTheme,
  renderCustomEmblemSvg,
} from './ToolEmblems';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Image,
  FileText,
  Calculator,
  Type,
  Code2,
  Wrench,
  Minimize2,
  Maximize2,
  RefreshCw,
  Crop,
  Files,
  Scissors,
  FileImage,
  Percent,
  CalendarDays,
  Tag,
  AlignLeft,
  CaseSensitive,
  Repeat,
  Braces,
  Binary,
  QrCode,
  KeyRound,
  ArrowLeftRight,
  Palette,
  Link2,
  Video,
  Info,
  Stamp,
  FileDown,
  FileOutput,
  RotateCw,
  ArrowUpDown,
  Lock,
  Unlock,
  Hash,
  Eye,
  FileCode,
  Scale,
  Landmark,
  TrendingUp,
  Receipt,
  Wallet,
  Clock,
  Sigma,
  ListFilter,
  Eraser,
  ArrowDownAZ,
  FlipHorizontal,
  Replace,
  Link,
  FileType,
  Shuffle,
  GitCompare,
  ListOrdered,
  BookOpen,
  CheckCircle2,
  Minimize,
  Fingerprint,
  ShieldCheck,
  Timer,
  Regex,
  KeySquare,
  Layout,
  SwatchBook,
  Globe,
  Dices,
  UserCheck,
  Gauge,
  Keyboard,
  Hourglass,
  Share2,
  Youtube,
  Instagram,
  BarChart3,
  Sparkles,
  MessageSquare,
  Download,
  Music,
  Film,
  Clapperboard,
  Bookmark,
  Tv,
  Headphones,
  VolumeX,
  Wand2,
  SlidersHorizontal,
};

export function ToolIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? Wrench;
  return <Icon className={className} aria-hidden="true" />;
}

const BADGE_SIZE_CLASSES = {
  xs: { box: 'h-7 w-7 rounded-[8px]', glyph: 'h-4 w-4', custom: 'h-5 w-5' },
  sm: { box: 'h-9 w-9 rounded-[10px]', glyph: 'h-[18px] w-[18px]', custom: 'h-6 w-6' },
  md: { box: 'h-11 w-11 rounded-[12px]', glyph: 'h-[22px] w-[22px]', custom: 'h-7 w-7' },
  lg: { box: 'h-13 w-13 rounded-[14px]', glyph: 'h-6 w-6', custom: 'h-8 w-8' },
} as const;

export function ToolBadgeIcon({
  slug,
  category,
  iconName,
  size = 'md',
  className = '',
}: {
  slug?: string;
  category?: CategoryId;
  iconName: string;
  size?: keyof typeof BADGE_SIZE_CLASSES;
  className?: string;
}) {
  const theme = getToolEmblemTheme(slug, category);
  const dims = BADGE_SIZE_CLASSES[size];
  const customSvg = slug ? renderCustomEmblemSvg(slug, dims.custom) : null;
  const Icon = ICON_MAP[iconName] ?? Wrench;

  return (
    <span
      className={`tool-emblem-tile relative inline-flex shrink-0 items-center justify-center text-white select-none ${dims.box} ${className}`}
      style={{
        background: theme.bg,
        boxShadow: `0 6px 16px -4px ${theme.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.28)`,
      }}
      aria-hidden="true"
    >
      {customSvg ?? <Icon className={dims.glyph} strokeWidth={2.2} aria-hidden="true" />}
    </span>
  );
}

export function CategoryBadgeIcon({
  categoryId,
  iconName,
  size = 'md',
  className = '',
}: {
  categoryId: CategoryId;
  iconName: string;
  size?: keyof typeof BADGE_SIZE_CLASSES;
  className?: string;
}) {
  const theme = CATEGORY_THEMES[categoryId];
  const dims = BADGE_SIZE_CLASSES[size];
  const Icon = ICON_MAP[iconName] ?? Wrench;

  return (
    <span
      className={`tool-emblem-tile relative inline-flex shrink-0 items-center justify-center text-white select-none ${dims.box} ${className}`}
      style={{
        background: theme.bg,
        boxShadow: `0 6px 16px -4px ${theme.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.28)`,
      }}
      aria-hidden="true"
    >
      <Icon className={dims.glyph} strokeWidth={2.2} aria-hidden="true" />
    </span>
  );
}
