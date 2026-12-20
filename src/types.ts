export type SectionType =
  | 'summary'
  | 'education'
  | 'experience'
  | 'skills'
  | 'languages'
  | 'certificates'
  | 'interests'
  | 'projects'
  | 'courses'
  | 'awards'
  | 'organisations'
  | 'publications'
  | 'references'
  | 'declaration'
  | 'custom';

export type LinkIconKey = 'linkedin' | 'github' | 'code' | 'globe' | 'twitter' | 'link';

export interface PersonalLink {
  id: string;
  label: string;
  value: string;
  icon: LinkIconKey;
}

export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  address: string;
  photo?: string;
}

export interface Entry {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
  /** Optional text alignment for description text */
  descriptionAlign?: 'left' | 'center' | 'right' | 'justify';
  /** Optional tech stack for projects */
  techStack?: string;
  /** Optional guide / mentor for projects */
  mentor?: string;
  /** Optional score / CGPA / percentage for education */
  score?: string;
  /** 0–5, used by skills / languages / certificates "Level" and bubble displays */
  level?: number;
  url?: string;
}

export type SectionColumn = 'left' | 'right';

export interface Section {
  id: string;
  type: SectionType;
  customName?: string;
  title: string;
  icon: string;
  visible: boolean;
  order: number;
  column: SectionColumn;
  pageBreak?: boolean;
  entries: Entry[];
}

export interface ResumeContent {
  personal: PersonalDetails;
  links: PersonalLink[];
  sections: Section[];
}

/* ----------------------------- Design ----------------------------- */

export type PageFormat = 'A4' | 'Letter';
export type ColumnMode = 'one' | 'two' | 'mix';
export type HeaderPosition = 'top' | 'left' | 'right';
export type EntryStructure = 'full' | 'columns';
export type DatePosition = 'right' | 'left' | 'split';
export type SubtitlePlacement = 'sameLine' | 'belowTitle';
export type TextAlign = 'left' | 'center';
export type DetailsArrangement = 'icon' | 'bullet' | 'bar';
export type IconFrame =
  | 'none'
  | 'circleFilled'
  | 'roundedFilled'
  | 'squareFilled'
  | 'circleOutline'
  | 'roundedOutline'
  | 'squareOutline';
export type PhotoPosition = 'left' | 'top' | 'right';
export type PhotoSize = 'xs' | 's' | 'm' | 'l' | 'xl';
export type PhotoShape = 'round' | 'square' | 'squareRounded' | 'portrait' | 'portraitRounded';
export type ColorArea = 'full' | 'header' | 'border';
export type ColorMode = 'single' | 'multi' | 'image';
export type HeadingStyle = 'plain' | 'underline' | 'shortLine' | 'bar' | 'dots';
export type HeadingIcons = 'none' | 'outline' | 'filled';
export type ListDisplay = 'grid' | 'rows' | 'compact' | 'bubble' | 'level';
export type SubinfoStyle = 'colon' | 'dash' | 'bracket';

export type AccentTarget =
  | 'name'
  | 'jobTitle'
  | 'headings'
  | 'headingLine'
  | 'headerIcons'
  | 'bars'
  | 'dates'
  | 'entryTitle'
  | 'entrySubtitle'
  | 'linkIcons';

export interface ListOptions {
  display: ListDisplay;
  rowSpacing: 'tight' | 'spacious';
  startBullets: boolean;
  subinfo: SubinfoStyle;
}

export interface Design {
  templateId: string;
  language: string;
  dateFormat: string;
  customDateFormat: string;
  pageFormat: PageFormat;
  columns: ColumnMode;
  headerPosition: HeaderPosition;
  columnWidthLeft: number;
  /** Tokens: 'personal' | section id | 'pagebreak:<id>' */
  sectionOrder: string[];
  entryLayout: {
    structure: EntryStructure;
    datePosition: DatePosition;
    subtitlePlacement: SubtitlePlacement;
    advancedOpen?: boolean;
    advanced: {
      uppercaseTitles: boolean;
      showLocation: boolean;
      showDescriptions: boolean;
    };
  };
  fontSize: {
    base: number;
    fullNameOffset: number;
    headingsOffset: number;
    entryHeaderOffset: number;
  };
  spacing: {
    lineHeight: number;
    elementSpacing: number;
    marginLR: number;
    marginTB: number;
  };
  headings: {
    style: HeadingStyle;
    capitalization: 'capitalize' | 'uppercase';
    icons: HeadingIcons;
  };
  font: {
    body: string;
    /** 'same' or a font slug */
    name: string;
  };
  colors: {
    area: ColorArea;
    mode: ColorMode;
    accent: string;
    text: string;
    background: string;
    image?: string;
    apply: Record<AccentTarget, boolean>;
  };
  header: {
    textAlign: TextAlign;
    detailsArrangement: DetailsArrangement;
    iconStyle: IconFrame;
    advancedOpen?: boolean;
    advanced: {
      showJobTitle: boolean;
      showLocation: boolean;
    };
  };
  photo: {
    show: boolean;
    grayscale: boolean;
    position: PhotoPosition;
    size: PhotoSize;
    shape: PhotoShape;
  };
  linkStyle: {
    underline: boolean;
    blue: boolean;
    icon: boolean;
    advancedOpen?: boolean;
    advanced: {
      showLabel: boolean;
    };
  };
  footer: {
    pageNumbers: boolean;
    email: boolean;
    name: boolean;
    advancedOpen?: boolean;
    advanced: {
      divider: boolean;
    };
  };
  sectionOptions: {
    summary: { inHeader: boolean; showHeading: boolean };
    skills: ListOptions;
    interests: ListOptions;
    certificates: ListOptions;
    languages: ListOptions;
    education: { order: 'degreeSchool' | 'schoolDegree' };
    experience: { order: 'titleEmployer' | 'employerTitle'; groupPromotions: boolean };
    declaration: { showHeading: boolean };
  };
}

export interface ShareSettings {
  enabled: boolean;
  shareToken: string;
  showDownload: boolean;
}

export interface Resume {
  id: string;
  title: string;
  templateId: string;
  updatedAt: string;
  createdAt: string;
  content: ResumeContent;
  design: Design;
  share: ShareSettings;
}

export interface ResumeRecord {
  id: string;
  title: string;
  templateId: string;
  content: ResumeContent;
  design: Design;
  share: ShareSettings;
  updatedAt: string;
  createdAt: string;
}

export type TemplateCategory = 'simple' | 'modern' | 'creative';

export interface ResumeTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  archetype: string;
  design: Design;
}
