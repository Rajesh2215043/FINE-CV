import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Download,
  Eye,
  FileDown,
  FileUp,
  Languages,
  LayoutTemplate,
  Mail,
  PenLine,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  SpellCheck2,
  Wand2,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { ResumeThumbnail } from '../lib/ResumePreview';
import { TemplateMini } from '../components/TemplatePicker';
import { ThemeToggle } from '../components/ui';
import { createSampleContent } from '../lib/defaults';
import { TEMPLATES, makeRecord } from '../lib/templates';
import type { ResumeContent } from '../types';
import { cn } from '../lib/utils';

/** Realistic fictional sample so the hero sheets look like a finished resume. */
function heroSampleContent(): ResumeContent {
  const base = createSampleContent();
  const patch: Record<string, Partial<{ title: string; subtitle: string; location: string; description: string; level: number }>> = {};
  const set = (type: string, i: number, p: Partial<{ title: string; subtitle: string; location: string; description: string; level: number }>) => {
    patch[`${type}:${i}`] = p;
  };
  set('summary', 0, {
    description:
      'Product designer with 6+ years of experience turning complex problems into clear, human-centred digital experiences. I care about accessible systems, thoughtful research and measurable outcomes.',
  });
  set('skills', 0, { title: 'Figma', subtitle: 'Expert', level: 5 });
  set('skills', 1, { title: 'Design Systems', subtitle: 'Expert', level: 5 });
  set('skills', 2, { title: 'Prototyping', subtitle: 'Advanced', level: 4 });
  set('skills', 3, { title: 'User Research', subtitle: 'Advanced', level: 4 });
  set('interests', 0, { title: 'Design Systems' });
  set('interests', 1, { title: 'Accessibility' });
  set('interests', 2, { title: 'Civic Tech' });
  set('certificates', 0, { title: 'Certified Professional in Accessibility Core Competencies', subtitle: 'IAAP' });
  set('custom', 0, {
    title: 'Design Mentor',
    subtitle: 'ADPList',
    location: 'Remote',
    description: 'Mentor early-career designers through portfolio reviews and weekly career coaching sessions.',
  });
  set('education', 0, {
    title: 'BFA, Interaction Design',
    subtitle: 'California College of the Arts',
    location: 'San Francisco, CA',
    description: 'Graduated with distinction. Thesis on accessible design systems for public-sector services.',
  });
  set('experience', 0, {
    title: 'Senior Product Designer',
    subtitle: 'Northstar Labs',
    location: 'San Francisco, CA',
    description:
      'Led design for a B2B analytics platform used by 40k teams. Shipped a component library that cut design-to-dev handoff time by 35%.',
  });
  set('projects', 0, {
    title: 'Open Design System',
    subtitle: 'Personal project',
    location: 'Remote',
    description: 'An open-source Figma + code design system with 2k GitHub stars, focused on accessibility-first patterns.',
  });
  return {
    ...base,
    personal: {
      fullName: 'Alex Morgan',
      jobTitle: 'Senior Product Designer',
      email: 'alex.morgan@example.com',
      phone: '+1 555 010 2030',
      address: 'San Francisco, CA',
    },
    links: [
      { id: 'hl-1', label: 'LinkedIn', value: 'linkedin.com/in/alexmorgan', icon: 'linkedin' },
      { id: 'hl-2', label: 'GitHub', value: 'github.com/alexmorgan', icon: 'github' },
      { id: 'hl-3', label: 'LeetCode', value: 'leetcode.com/alexmorgan', icon: 'code' },
    ],
    sections: base.sections.map((s) => ({
      ...s,
      entries: s.entries.map((entry, i) => ({ ...entry, ...(patch[`${s.type}:${i}`] ?? {}) })),
    })),
  };
}

/* ---------------------------------- Nav ---------------------------------- */

function LandingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-panel">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="Fine CV home" className="shrink-0">
          <Brand />
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium md:flex" aria-label="Landing">
          <a href="#features" className="rounded-lg px-3 py-2 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">
            Features
          </a>
          <a href="#templates" className="rounded-lg px-3 py-2 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">
            Templates
          </a>
          <a href="#ai-tools" className="rounded-lg px-3 py-2 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">
            AI Tools
          </a>
          <a href="#how" className="rounded-lg px-3 py-2 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">
            How it works
          </a>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle compact />
          <Link to="/login" className="btn-secondary btn-sm hidden px-3.5 py-2 sm:inline-flex">
            Log in
          </Link>
          <Link to="/signup" className="btn-primary btn-sm px-3.5 py-2">
            Get started free
          </Link>
        </div>
      </div>
    </header>
  );
}

/* -------------------------------- 3D hero -------------------------------- */

function HeroScene() {
  const content = useMemo(heroSampleContent, []);
  const main = useMemo(
    () => ({ ...makeRecord(TEMPLATES[0], 'Alex Morgan', { populated: true }), content }),
    [content],
  );
  const back = useMemo(
    () => ({ ...makeRecord(TEMPLATES[13] ?? TEMPLATES[1], 'Alex Morgan', { populated: true }), content }),
    [content],
  );
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 … 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -10, y: px * 14 });
  };

  return (
    <div
      className="landing-scene relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[540px]"
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      aria-hidden="true"
    >
      <div
        className="landing-tilt absolute inset-0"
        style={{ transform: `rotateX(${4 + tilt.x}deg) rotateY(${-7 + tilt.y}deg)` }}
      >
        {/* Back sheet */}
        <div className="landing-layer-back absolute right-0 top-6 hidden sm:block">
          <ResumeThumbnail content={back.content} design={back.design} width={270} />
        </div>
        {/* Main sheet (offset via left/margin — transform is owned by .landing-layer-main) */}
        <div className="landing-layer-main absolute left-[6%] top-2 sm:left-6">
          <ResumeThumbnail content={main.content} design={main.design} width={320} />
        </div>

        {/* Floating status chips (translateZ above the sheet) */}
        <div className="landing-chip absolute left-1 top-10 sm:left-0" style={{ transform: 'translateZ(90px)' }}>
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-xs font-medium text-ink">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] bg-accent text-accent-ink">
              <Check className="h-3 w-3" strokeWidth={2.75} />
            </span>
            All changes saved
          </span>
        </div>
        <div className="landing-chip absolute right-0 top-40 sm:right-2" style={{ transform: 'translateZ(70px)' }}>
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-xs font-medium text-ink">
            <FileDown className="h-4 w-4 text-muted" />
            PDF exported · fonts embedded
          </span>
        </div>
        <div className="landing-chip absolute bottom-8 left-4 sm:left-10" style={{ transform: 'translateZ(110px)' }}>
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-xs font-medium text-ink">
            <Share2 className="h-4 w-4 text-muted" />
            Private link ready to share
          </span>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Flat decorative rings */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full border border-line" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-[320px] w-[320px] rounded-full border border-line" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 -left-56 h-[420px] w-[420px] rounded-full border border-line" />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="reveal max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted">
            <Sparkles className="h-3.5 w-3.5" /> Resume builder · Free forever
          </span>
          <h1 className="mt-5 text-balance text-[40px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
            Build a resume with quiet precision.
          </h1>
          <p className="mt-4 text-pretty text-base leading-relaxed text-muted sm:text-lg">
            Start from one of 108 professionally structured templates, refine every
            detail in a live split-screen studio, and download a crisp,
            print-ready PDF in minutes.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/signup" className="btn-primary px-6 py-3 text-base">
              Create your resume <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#templates" className="btn-secondary px-6 py-3 text-base">
              <LayoutTemplate className="h-4 w-4" /> Browse templates
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            {['No credit card required', 'Unlimited resumes', 'Private by default'].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-ink" strokeWidth={2.5} /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="reveal">
          <HeroScene />
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- Stats --------------------------------- */

const STATS: { value: string; label: string }[] = [
  { value: '108', label: 'Templates, all free' },
  { value: '35', label: 'Font families included' },
  { value: 'A4 + Letter', label: 'Print-perfect page sizes' },
  { value: '100%', label: 'Autosaved to your account' },
];

function Stats() {
  return (
    <section className="border-y border-line bg-panel">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-px lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="reveal px-5 py-6 text-center sm:py-7">
            <div className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{s.value}</div>
            <div className="mt-1 text-xs text-muted sm:text-sm">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- Features -------------------------------- */

const FEATURES: { icon: React.ReactNode; title: string; text: string }[] = [
  {
    icon: <Eye className="h-5 w-5" />,
    title: 'Live split-screen studio',
    text: 'Edit on the left, watch your A4 or Letter page update instantly on the right. What you see is exactly what you download.',
  },
  {
    icon: <Save className="h-5 w-5" />,
    title: 'Autosave, always on',
    text: 'Every keystroke is saved to your account with a local draft backup, so a closed tab or crash never loses your work.',
  },
  {
    icon: <FileDown className="h-5 w-5" />,
    title: 'Print-ready PDF export',
    text: 'One click generates a crisp PDF with selectable text, embedded fonts, and correct page numbers — free, unlimited.',
  },
  {
    icon: <FileUp className="h-5 w-5" />,
    title: 'Import your old resume',
    text: 'Drop in a PDF, DOCX, image, or text — Fine CV parses it into clean, editable sections automatically, right in your browser.',
  },
  {
    icon: <Share2 className="h-5 w-5" />,
    title: 'Private share links',
    text: 'Generate a read-only link anyone can open — no account needed. Turn sharing off anytime to revoke access instantly.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: 'Secure by default',
    text: 'Your resumes are private to your account with row-level security, and idle sessions sign out automatically after an hour.',
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-20">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="reveal max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-tertiary">Features</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Everything you need, nothing you don’t
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            A focused workspace for building a resume that looks sharp on screen
            and on paper — without paywalls getting in the way.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="reveal rounded-xl border border-line bg-panel p-6 transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
                {f.icon}
              </span>
              <h3 className="mt-4 text-base font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- Templates -------------------------------- */

const SHOWCASE_INDEXES = [0, 12, 24, 36, 48, 60];

function Templates() {
  const picks = SHOWCASE_INDEXES.map((i) => TEMPLATES[i]).filter(Boolean).slice(0, 5);
  return (
    <section id="templates" className="scroll-mt-20 border-t border-line bg-panel">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="reveal flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-tertiary">Templates</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              108 templates, every one included
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              From a clean classic to a bold modern layout — restyle any template
              with your fonts, colors, and spacing while keeping your content.
            </p>
          </div>
          <Link to="/signup" className="btn-secondary">
            See all templates <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {picks.map((t) => (
            <Link key={t.id} to="/signup" className="group reveal block" aria-label={`Use the ${t.name} template`}>
              <div className="overflow-hidden rounded-xl border border-line bg-panel transition-colors duration-150 ease-out group-hover:border-line-strong">
                <TemplateMini design={t.design} className="!rounded-none !border-0" />
              </div>
              <p className="mt-2.5 truncate px-0.5 text-sm font-medium text-ink transition-colors duration-150 ease-out group-hover:text-muted">
                {t.name}
              </p>
              <p className="px-0.5 text-xs capitalize text-muted">
                {t.category} · {t.archetype}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- AI tools -------------------------------- */

const AI_TOOLS: { icon: React.ReactNode; title: string; text: string }[] = [
  { icon: <Languages className="h-4 w-4" />, title: 'Translate in one click', text: 'A localized copy of your resume — your original stays untouched.' },
  { icon: <Wand2 className="h-4 w-4" />, title: 'Improve writing', text: 'Sharper, more confident wording applied to any field in one click.' },
  { icon: <Mail className="h-4 w-4" />, title: 'Draft cover letter', text: 'A tailored letter generated from the experience already on your resume.' },
  { icon: <Sparkles className="h-4 w-4" />, title: 'Generate summary', text: 'A professional opening paragraph tuned to your target role.' },
  { icon: <SpellCheck2 className="h-4 w-4" />, title: 'Spelling & grammar', text: 'Every field scanned for slips — fix them one by one or all at once.' },
];

function AiToolsBand() {
  return (
    <section id="ai-tools" className="scroll-mt-20">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="reveal overflow-hidden rounded-2xl bg-[#18181B] px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-white/80">
                <Sparkles className="h-3.5 w-3.5" /> AI writing tools
              </p>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Writing help, built right in
              </h2>
              <p className="mt-3 text-pretty text-base leading-relaxed text-white/70">
                Five focused tools that polish your words — and they run entirely
                in your browser, so your resume content never leaves your device.
              </p>
              <Link to="/signup" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#F4F4F5] px-5 py-2.5 text-sm font-medium text-[#09090B] transition-colors duration-150 ease-out hover:bg-white">
                Try the AI tools <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ul className="divide-y divide-white/15">
              {AI_TOOLS.map((t) => (
                <li key={t.title} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white">
                    {t.icon}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/65">{t.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ How it works ------------------------------ */

const STEPS: { icon: React.ReactNode; title: string; text: string }[] = [
  {
    icon: <LayoutTemplate className="h-5 w-5" />,
    title: 'Pick a template',
    text: 'Choose from 108 designs or start blank — then make it yours with fonts, colors, and layout.',
  },
  {
    icon: <PenLine className="h-5 w-5" />,
    title: 'Add your content',
    text: 'Fill in your details section by section, or import an existing resume and let Fine CV structure it for you.',
  },
  {
    icon: <Download className="h-5 w-5" />,
    title: 'Download & share',
    text: 'Export a print-ready PDF with embedded fonts, or send a private read-only link anywhere.',
  },
];

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-line bg-panel">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="reveal max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-tertiary">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            From blank page to hired, in three steps
          </h2>
        </div>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal rounded-xl border border-line bg-canvas p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-panel text-ink">
                  {s.icon}
                </span>
                <span className="text-sm font-semibold text-tertiary">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------- CTA ----------------------------------- */

function Cta() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <div className="reveal mx-auto max-w-2xl">
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Your next role starts with a better resume.
          </h2>
          <p className="mt-3 text-pretty text-base leading-relaxed text-muted">
            Create a free account, pick a template, and have a polished,
            print-ready resume before your coffee cools.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/signup" className="btn-primary px-6 py-3 text-base">
              Create your resume <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-base">
              Log in
            </Link>
          </div>
          <p className="mt-5 inline-flex items-center gap-1.5 text-sm text-muted">
            <Clock className="h-4 w-4" /> Free forever · No credit card · Autosaved privately
          </p>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- Footer --------------------------------- */

function LandingFooter() {
  return (
    <footer className="border-t border-line bg-panel">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Brand compact />
          <span className="hidden text-sm text-muted sm:inline">Resumes with quiet precision.</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1 text-sm font-medium" aria-label="Footer">
          <a href="#features" className="rounded-lg px-2.5 py-1.5 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">Features</a>
          <a href="#templates" className="rounded-lg px-2.5 py-1.5 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">Templates</a>
          <Link to="/login" className="rounded-lg px-2.5 py-1.5 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">Log in</Link>
          <Link to="/signup" className="rounded-lg px-2.5 py-1.5 text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink">Sign up</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-7xl px-4 py-4 text-xs text-tertiary sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Fine CV. Your resumes stay private in your account.
        </p>
      </div>
    </footer>
  );
}

/* ---------------------------------- Page ---------------------------------- */

export function LandingPage() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <LandingNav />
      <main>
        <Hero />
        <Stats />
        <Features />
        <Templates />
        <AiToolsBand />
        <HowItWorks />
        <Cta />
      </main>
      <LandingFooter />
    </div>
  );
}

export default LandingPage;
