import {
  Award,
  BadgeCheck,
  BookMarked,
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Compass,
  FileText,
  FlaskConical,
  FolderKanban,
  Github,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  Languages,
  Layers,
  Lightbulb,
  Link2,
  Linkedin,
  type LucideIcon,
  Mail,
  MapPin,
  Megaphone,
  Palette,
  PenLine,
  Phone,
  Rocket,
  ScrollText,
  Sparkles,
  Star,
  Target,
  Trophy,
  Twitter,
  User,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type { LinkIconKey } from '../types';

const MAP: Record<string, LucideIcon> = {
  FileText,
  GraduationCap,
  Briefcase,
  Sparkles,
  Languages,
  BadgeCheck,
  Award,
  Heart,
  FolderKanban,
  BookOpen,
  Trophy,
  Users,
  BookMarked,
  UserCheck,
  PenLine,
  Layers,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Code2,
  Camera,
  Compass,
  Target,
  Lightbulb,
  Star,
  Rocket,
  Palette,
  Wrench,
  Megaphone,
  FlaskConical,
  Handshake,
  ScrollText,
};

export const SECTION_ICON_OPTIONS: string[] = Object.keys(MAP);

const FALLBACK: LucideIcon = FileText;

export function SectionIcon({ name, className, strokeWidth = 2 }: { name: string; className?: string; strokeWidth?: number }) {
  const Cmp = MAP[name] || FALLBACK;
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

const LINK_MAP: Record<LinkIconKey, LucideIcon> = {
  linkedin: Linkedin,
  github: Github,
  code: Code2,
  globe: Globe,
  twitter: Twitter,
  link: Link2,
};

export const LINK_ICON_OPTIONS: { key: LinkIconKey; label: string }[] = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'github', label: 'GitHub' },
  { key: 'code', label: 'LeetCode / Code' },
  { key: 'globe', label: 'Portfolio / Website' },
  { key: 'twitter', label: 'Twitter / X' },
  { key: 'link', label: 'Custom link' },
];

export function LinkIcon({ name, className }: { name: LinkIconKey; className?: string }) {
  const Cmp = LINK_MAP[name] || Link2;
  return <Cmp className={className} aria-hidden="true" />;
}
