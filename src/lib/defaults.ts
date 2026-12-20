import type {
  AccentTarget,
  Design,
  Entry,
  PersonalLink,
  ResumeContent,
  Section,
  SectionType,
} from '../types';
import { uid } from './utils';

export const PERSONAL_TOKEN = 'personal';
export const PAGEBREAK_PREFIX = 'pagebreak:';

export const ACCENT_TARGETS: { key: AccentTarget; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'jobTitle', label: 'Job title' },
  { key: 'headings', label: 'Headings' },
  { key: 'headingLine', label: 'Headings line' },
  { key: 'headerIcons', label: 'Header icons' },
  { key: 'bars', label: 'Dots/bars/bubbles' },
  { key: 'dates', label: 'Dates' },
  { key: 'entryTitle', label: 'Entry title' },
  { key: 'entrySubtitle', label: 'Entry subtitle' },
  { key: 'linkIcons', label: 'Link icons' },
];

export const ACCENT_SWATCHES = [
  { name: 'Charcoal', value: '#18181B' },
  { name: 'Forest', value: '#1F4D3D' },
  { name: 'Slate Navy', value: '#1E293B' },
  { name: 'Burgundy', value: '#5B2333' },
  { name: 'Warm Bronze', value: '#6B4F3B' },
];

export const RESUME_LANGUAGES = [
  'English (US)',
  'English (UK)',
  'German',
  'Spanish',
  'Arabic',
  'French',
  'Portuguese',
  'Italian',
  'Turkish',
  'Japanese',
  'Dutch',
  'Polish',
  'Swedish',
  'Danish',
  'Norwegian',
  'Finnish',
  'Greek',
  'Hungarian',
  'Czech',
  'Hebrew',
  'Serbian',
  'Bulgarian',
  'Croatian',
  'Russian',
  'Uzbek',
];

export const TRANSLATE_LANGUAGES = [
  'English (US)',
  'English (UK)',
  'German',
  'Spanish',
  'Portuguese',
  'Russian',
  'Uzbek',
  'French',
  'Italian',
  'Japanese',
  'Dutch',
  'Norwegian',
  'Swedish',
  'Finnish',
  'Danish',
  'Turkish',
  'Arabic',
  'Hebrew',
  'Greek',
  'Polish',
  'Hungarian',
  'Czech',
  'Bulgarian',
  'Serbian',
  'Croatian',
];

export const DATE_FORMATS: { key: string; label: string }[] = [
  { key: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { key: 'MMM DD, YYYY', label: 'MMM DD, YYYY' },
  { key: 'MMMM Do, YYYY', label: 'MMMM Do, YYYY' },
  { key: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
  { key: 'DD.MM.YYYY', label: 'DD.MM.YYYY' },
  { key: 'DD MMM YYYY', label: 'DD MMM YYYY' },
  { key: 'Do MMMM YYYY', label: 'Do MMMM YYYY' },
  { key: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
  { key: 'YYYY.MM.DD', label: 'YYYY.MM.DD' },
  { key: 'YYYY/MM/DD', label: 'YYYY/MM/DD' },
  { key: 'YYYY MMM DD', label: 'YYYY MMM DD' },
  { key: 'YYYY MMMM DD', label: 'YYYY MMMM DD' },
  { key: 'Custom', label: 'Custom' },
];

export interface SectionCatalogItem {
  type: SectionType;
  label: string;
  description: string;
  defaultTitle: string;
  icon: string;
}

export const SECTION_CATALOG: SectionCatalogItem[] = [
  {
    type: 'summary',
    label: 'Summary',
    description: 'Add a short summary of your key strengths, experience, and career goals.',
    defaultTitle: 'Summary',
    icon: 'FileText',
  },
  {
    type: 'education',
    label: 'Education',
    description: 'Add your degrees and schools. Include your focus, honors, or exchange terms.',
    defaultTitle: 'Education',
    icon: 'GraduationCap',
  },
  {
    type: 'experience',
    label: 'Professional Experience',
    description: 'Add your professional roles and employer history including internships.',
    defaultTitle: 'Professional Experience',
    icon: 'Briefcase',
  },
  {
    type: 'skills',
    label: 'Skills',
    description: 'Add your hard and soft skills that help you stand out from the crowd today.',
    defaultTitle: 'Skills',
    icon: 'Sparkles',
  },
  {
    type: 'languages',
    label: 'Languages',
    description: 'Add your languages and proficiency level to show your communication range.',
    defaultTitle: 'Languages',
    icon: 'Languages',
  },
  {
    type: 'certificates',
    label: 'Certificates',
    description: 'Add your industry certificates or licences. Include issuer and date earned.',
    defaultTitle: 'Certificates',
    icon: 'BadgeCheck',
  },
  {
    type: 'interests',
    label: 'Interests',
    description: 'Add your interests and hobbies to show your personality beyond work.',
    defaultTitle: 'Area of Interest',
    icon: 'Heart',
  },
  {
    type: 'projects',
    label: 'Projects',
    description: 'Showcase personal or professional projects that highlight your skills.',
    defaultTitle: 'Projects',
    icon: 'FolderKanban',
  },
  {
    type: 'courses',
    label: 'Courses',
    description: 'Add courses and training that strengthen your expertise.',
    defaultTitle: 'Courses',
    icon: 'BookOpen',
  },
  {
    type: 'awards',
    label: 'Awards',
    description: 'List awards, honors and recognitions you have received.',
    defaultTitle: 'Awards',
    icon: 'Trophy',
  },
  {
    type: 'organisations',
    label: 'Organisations',
    description: 'Add memberships and roles in professional or volunteer organisations.',
    defaultTitle: 'Organisations',
    icon: 'Users',
  },
  {
    type: 'publications',
    label: 'Publications',
    description: 'List articles, papers or research you have published.',
    defaultTitle: 'Publications',
    icon: 'BookMarked',
  },
  {
    type: 'references',
    label: 'References',
    description: 'Add references who can vouch for your work and character.',
    defaultTitle: 'References',
    icon: 'UserCheck',
  },
  {
    type: 'declaration',
    label: 'Declaration',
    description: 'Add a declaration or statement to close your resume.',
    defaultTitle: 'Declaration',
    icon: 'PenLine',
  },
  {
    type: 'custom',
    label: 'Custom',
    description: 'Add a custom section for anything else, or combine sections cleanly.',
    defaultTitle: 'Custom Section',
    icon: 'Layers',
  },
];

export const catalogItem = (type: SectionType): SectionCatalogItem =>
  SECTION_CATALOG.find((c) => c.type === type) || SECTION_CATALOG[SECTION_CATALOG.length - 1];

export const allAccentTargets = (value: boolean): Record<AccentTarget, boolean> => ({
  name: value,
  jobTitle: value,
  headings: value,
  headingLine: value,
  headerIcons: value,
  bars: value,
  dates: value,
  entryTitle: value,
  entrySubtitle: value,
  linkIcons: value,
});

export const DEFAULT_ACCENT_TARGETS: Record<AccentTarget, boolean> = {
  name: true,
  jobTitle: false,
  headings: true,
  headingLine: true,
  headerIcons: false,
  bars: true,
  dates: false,
  entryTitle: false,
  entrySubtitle: false,
  linkIcons: false,
};

const baseSectionOptions = (): Design['sectionOptions'] => ({
  summary: { inHeader: false, showHeading: true },
  skills: { display: 'rows', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' },
  interests: { display: 'bubble', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' },
  certificates: { display: 'rows', rowSpacing: 'tight', startBullets: false, subinfo: 'dash' },
  languages: { display: 'rows', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' },
  education: { order: 'degreeSchool' },
  experience: { order: 'titleEmployer', groupPromotions: false },
  declaration: { showHeading: true },
});

/** Defaults for a blank resume created via “Create resume now”. */
export const blankDefaults = (): Design => ({
  templateId: 'classic-clear',
  language: 'English (UK)',
  dateFormat: 'DD/MM/YYYY',
  customDateFormat: 'DD MMM YYYY',
  pageFormat: 'A4',
  columns: 'one',
  headerPosition: 'top',
  columnWidthLeft: 32,
  sectionOrder: [PERSONAL_TOKEN],
  entryLayout: {
    structure: 'full',
    datePosition: 'right',
    subtitlePlacement: 'sameLine',
    advancedOpen: false,
    advanced: { uppercaseTitles: false, showLocation: true, showDescriptions: true },
  },
  fontSize: { base: 11, fullNameOffset: 14, headingsOffset: 2, entryHeaderOffset: 0 },
  spacing: { lineHeight: 1.3, elementSpacing: 2, marginLR: 16, marginTB: 16 },
  headings: { style: 'underline', capitalization: 'capitalize', icons: 'none' },
  font: { body: 'source-sans-pro', name: 'same' },
  colors: {
    area: 'full',
    mode: 'single',
    accent: '#18181B',
    text: '#18181B',
    background: '#FFFFFF',
    apply: { ...DEFAULT_ACCENT_TARGETS },
  },
  header: {
    textAlign: 'left',
    detailsArrangement: 'icon',
    iconStyle: 'none',
    advancedOpen: false,
    advanced: { showJobTitle: true, showLocation: true },
  },
  photo: { show: true, grayscale: false, position: 'right', size: 'm', shape: 'round' },
  linkStyle: { underline: false, blue: false, icon: true, advancedOpen: false, advanced: { showLabel: true } },
  footer: { pageNumbers: true, email: true, name: true, advancedOpen: false, advanced: { divider: false } },
  sectionOptions: baseSectionOptions(),
});

/** Defaults for a populated resume created from a template. */
export const populatedDefaults = (): Design => {
  const d = blankDefaults();
  d.font = { body: 'alegreya', name: 'same' };
  d.columns = 'two';
  d.headerPosition = 'top';
  d.columnWidthLeft = 32;
  d.fontSize = { base: 10.5, fullNameOffset: 14, headingsOffset: 2, entryHeaderOffset: 0 };
  d.spacing = { lineHeight: 1.2, elementSpacing: 2, marginLR: 12, marginTB: 12 };
  d.photo = { show: true, grayscale: false, position: 'right', size: 'm', shape: 'round' };
  d.sectionOptions.skills = { display: 'rows', rowSpacing: 'tight', startBullets: true, subinfo: 'colon' };
  d.sectionOptions.interests = { display: 'bubble', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' };
  d.sectionOptions.certificates = { display: 'rows', rowSpacing: 'tight', startBullets: true, subinfo: 'dash' };
  return d;
};

export const defaultEntry = (type: SectionType): Entry => {
  const entry: Entry = {
    id: uid('e'),
    title: '',
    subtitle: '',
    location: '',
    startDate: '',
    endDate: '',
    description: '',
  };
  if (type === 'skills' || type === 'languages' || type === 'interests' || type === 'certificates') {
    entry.level = 4;
  }
  return entry;
};

const compactTypes: SectionType[] = ['skills', 'languages', 'certificates', 'interests', 'declaration'];

export const sectionColumnFor = (type: SectionType, columns: Design['columns']): 'left' | 'right' => {
  if (columns === 'one') return 'right';
  return compactTypes.includes(type) ? 'left' : 'right';
};

export const makeSection = (
  type: SectionType,
  overrides: Partial<Section> = {},
  columns: Design['columns'] = 'two',
): Section => {
  const cat = catalogItem(type);
  return {
    id: uid('s'),
    type,
    customName: type === 'custom' ? overrides.customName || cat.defaultTitle : undefined,
    title: overrides.title ?? cat.defaultTitle,
    icon: overrides.icon ?? cat.icon,
    visible: true,
    order: 0,
    column: overrides.column ?? sectionColumnFor(type, columns),
    entries: overrides.entries ?? [],
    ...overrides,
  };
};

const e = (
  id: string,
  title: string,
  subtitle: string,
  location: string,
  startDate: string,
  endDate: string,
  description: string,
  extra: Partial<Entry> = {},
): Entry => ({ id, title, subtitle, location, startDate, endDate, description, ...extra });

export const SAMPLE_PERSONAL = {
  fullName: 'Your Name',
  jobTitle: 'Your Job Title',
  email: 'you@example.com',
  phone: '+0 000 000 0000',
  address: 'City, Country',
};

export const SAMPLE_LINKS: PersonalLink[] = [
  { id: 'link-linkedin', label: 'LinkedIn', value: 'linkedin.com/in/your-profile', icon: 'linkedin' },
  { id: 'link-github', label: 'GitHub', value: 'github.com/your-username', icon: 'github' },
  { id: 'link-portfolio', label: 'Portfolio', value: 'your-website.com', icon: 'globe' },
];

/** Starter resume content with simple guidance for each section. */
export const createSampleContent = (): ResumeContent => {
  const summary = makeSection('summary', {
    title: 'Summary',
    column: 'right',
    entries: [
      e(
        'e-summary',
        '',
        '',
        '',
        '',
        '',
        'Write a short 2–3 sentence overview of your background, key strengths, and what you are aiming for next.',
      ),
    ],
  });
  const skills = makeSection('skills', {
    title: 'Skills',
    column: 'left',
    entries: [
      e('e-s1', 'Core Skill 1', 'Level', '', '', '', '', { level: 5 }),
      e('e-s2', 'Core Skill 2', 'Level', '', '', '', '', { level: 4 }),
      e('e-s3', 'Tool or Technology', 'Level', '', '', '', '', { level: 4 }),
      e('e-s4', 'Soft Skill', 'Level', '', '', '', '', { level: 3 }),
    ],
  });
  const interests = makeSection('interests', {
    title: 'Interests',
    column: 'left',
    entries: [
      e('e-i1', 'Focus Area', '', '', '', '', ''),
      e('e-i2', 'Domain', '', '', '', '', ''),
      e('e-i3', 'Hobby', '', '', '', '', ''),
    ],
  });
  const certificates = makeSection('certificates', {
    title: 'Certifications',
    column: 'left',
    entries: [
      e('e-c1', 'Certificate Name', 'Issuing Organisation', '', '', '', '', { level: 5 }),
    ],
  });
  const leadership = makeSection('custom', {
    customName: 'Activities',
    title: 'Activities',
    icon: 'Users',
    column: 'left',
    entries: [
      e(
        'e-l1',
        'Role or Title',
        'Organisation or Group',
        'Location',
        '',
        '',
        'Add leadership roles, volunteering, or community activities.',
      ),
    ],
  });
  const education = makeSection('education', {
    title: 'Education',
    column: 'right',
    entries: [
      e(
        'e-ed1',
        'Degree or Programme',
        'University or School',
        'City, Country',
        '',
        '',
        'Include your focus area, relevant coursework, or honours.',
      ),
    ],
  });
  const experience = makeSection('experience', {
    title: 'Experience',
    column: 'right',
    entries: [
      e(
        'e-ex1',
        'Job Title',
        'Company Name',
        'City or Remote',
        '',
        '',
        'Describe your main responsibilities and key achievements in this role.',
      ),
    ],
  });
  const projects = makeSection('projects', {
    title: 'Projects',
    column: 'right',
    entries: [
      e(
        'e-p1',
        'Project Name',
        'Personal or Team Project',
        'Remote',
        '',
        '',
        'Summarise what you built, the tools you used, and the outcome.',
      ),
    ],
  });

  const sections = [summary, skills, interests, certificates, leadership, education, experience, projects];
  sections.forEach((s, i) => (s.order = i));

  return {
    personal: { ...SAMPLE_PERSONAL },
    links: SAMPLE_LINKS.map((l) => ({ ...l })),
    sections,
  };
};

export const createBlankContent = (): ResumeContent => ({
  personal: { fullName: '', jobTitle: '', email: '', phone: '', address: '' },
  links: [],
  sections: [],
});

/** Sample section order incl. page-break markers. */
export const sampleSectionOrder = (content: ResumeContent): string[] => {
  const [summary, skills, interests, certs, leadership, education, experience, projects] = content.sections;
  return [
    PERSONAL_TOKEN,
    summary.id,
    skills.id,
    interests.id,
    certs.id,
    leadership.id,
    `${PAGEBREAK_PREFIX}pb-1`,
    education.id,
    experience.id,
    projects.id,
    `${PAGEBREAK_PREFIX}pb-2`,
  ];
};

export const newPageBreakToken = () => `${PAGEBREAK_PREFIX}${uid('pb')}`;
