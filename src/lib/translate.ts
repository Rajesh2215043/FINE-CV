import type { Design, ResumeContent } from '../types';

interface LangPack {
  label: string;
  titles: Record<string, string>;
  levels: Record<string, string>;
}

/**
 * Tiny offline phrase book for the local-demo "Translate resume" tool.
 * It localises section titles and proficiency labels; body text stays as written.
 */
const PACKS: Record<string, LangPack> = {
  Spanish: {
    label: 'Spanish',
    titles: {
      Summary: 'Resumen',
      'Career Vision': 'Visión profesional',
      'Professional Summary': 'Resumen profesional',
      Profile: 'Perfil',
      Education: 'Educación',
      'Professional Experience': 'Experiencia profesional',
      Experience: 'Experiencia',
      'Work Experience': 'Experiencia laboral',
      Internship: 'Prácticas',
      Skills: 'Habilidades',
      'Skill Set': 'Conjunto de habilidades',
      Languages: 'Idiomas',
      Certificates: 'Certificados',
      Certifications: 'Certificaciones',
      Interests: 'Intereses',
      'Area of Interest': 'Áreas de interés',
      Projects: 'Proyectos',
      Courses: 'Cursos',
      Awards: 'Premios',
      Organisations: 'Organizaciones',
      Publications: 'Publicaciones',
      References: 'Referencias',
      Declaration: 'Declaración',
      'Leadership Activities': 'Actividades de liderazgo',
      'Custom Section': 'Sección personalizada',
    },
    levels: { Expert: 'Experto', Advanced: 'Avanzado', Intermediate: 'Intermedio', Beginner: 'Principiante', Native: 'Nativo', Fluent: 'Fluido' },
  },
  French: {
    label: 'French',
    titles: {
      Summary: 'Résumé',
      'Career Vision': 'Projet professionnel',
      'Professional Summary': 'Résumé professionnel',
      Profile: 'Profil',
      Education: 'Formation',
      'Professional Experience': 'Expérience professionnelle',
      Experience: 'Expérience',
      'Work Experience': 'Expérience professionnelle',
      Internship: 'Stages',
      Skills: 'Compétences',
      'Skill Set': 'Ensemble de compétences',
      Languages: 'Langues',
      Certificates: 'Certificats',
      Certifications: 'Certifications',
      Interests: 'Centres d’intérêt',
      'Area of Interest': 'Domaines d’intérêt',
      Projects: 'Projets',
      Courses: 'Formations',
      Awards: 'Distinctions',
      Organisations: 'Organisations',
      Publications: 'Publications',
      References: 'Références',
      Declaration: 'Déclaration',
      'Leadership Activities': 'Activités de leadership',
      'Custom Section': 'Section personnalisée',
    },
    levels: { Expert: 'Expert', Advanced: 'Avancé', Intermediate: 'Intermédiaire', Beginner: 'Débutant', Native: 'Langue maternelle', Fluent: 'Courant' },
  },
  German: {
    label: 'German',
    titles: {
      Summary: 'Zusammenfassung',
      'Career Vision': 'Berufliche Vision',
      'Professional Summary': 'Berufliches Profil',
      Profile: 'Profil',
      Education: 'Ausbildung',
      'Professional Experience': 'Berufserfahrung',
      Experience: 'Erfahrung',
      'Work Experience': 'Berufserfahrung',
      Internship: 'Praktika',
      Skills: 'Fähigkeiten',
      'Skill Set': 'Kompetenzprofil',
      Languages: 'Sprachen',
      Certificates: 'Zertifikate',
      Certifications: 'Zertifizierungen',
      Interests: 'Interessen',
      'Area of Interest': 'Interessengebiete',
      Projects: 'Projekte',
      Courses: 'Kurse',
      Awards: 'Auszeichnungen',
      Organisations: 'Organisationen',
      Publications: 'Publikationen',
      References: 'Referenzen',
      Declaration: 'Erklärung',
      'Leadership Activities': 'Führungsaktivitäten',
      'Custom Section': 'Eigener Abschnitt',
    },
    levels: { Expert: 'Experte', Advanced: 'Fortgeschritten', Intermediate: 'Mittelstufe', Beginner: 'Anfänger', Native: 'Muttersprache', Fluent: 'Fließend' },
  },
  Portuguese: {
    label: 'Portuguese',
    titles: {
      Summary: 'Resumo',
      'Career Vision': 'Visão de carreira',
      'Professional Summary': 'Resumo profissional',
      Profile: 'Perfil',
      Education: 'Educação',
      'Professional Experience': 'Experiência profissional',
      Experience: 'Experiência',
      'Work Experience': 'Experiência profissional',
      Internship: 'Estágios',
      Skills: 'Habilidades',
      'Skill Set': 'Conjunto de habilidades',
      Languages: 'Idiomas',
      Certificates: 'Certificados',
      Certifications: 'Certificações',
      Interests: 'Interesses',
      'Area of Interest': 'Áreas de interesse',
      Projects: 'Projetos',
      Courses: 'Cursos',
      Awards: 'Prémios',
      Organisations: 'Organizações',
      Publications: 'Publicações',
      References: 'Referências',
      Declaration: 'Declaração',
      'Leadership Activities': 'Atividades de liderança',
      'Custom Section': 'Seção personalizada',
    },
    levels: { Expert: 'Especialista', Advanced: 'Avançado', Intermediate: 'Intermédio', Beginner: 'Iniciante', Native: 'Nativo', Fluent: 'Fluente' },
  },
  Italian: {
    label: 'Italian',
    titles: {
      Summary: 'Sintesi',
      'Career Vision': 'Visione professionale',
      'Professional Summary': 'Profilo professionale',
      Profile: 'Profilo',
      Education: 'Formazione',
      'Professional Experience': 'Esperienza professionale',
      Experience: 'Esperienza',
      'Work Experience': 'Esperienza lavorativa',
      Internship: 'Tirocini',
      Skills: 'Competenze',
      'Skill Set': 'Set di competenze',
      Languages: 'Lingue',
      Certificates: 'Certificati',
      Certifications: 'Certificazioni',
      Interests: 'Interessi',
      'Area of Interest': 'Aree di interesse',
      Projects: 'Progetti',
      Courses: 'Corsi',
      Awards: 'Premi',
      Organisations: 'Organizzazioni',
      Publications: 'Pubblicazioni',
      References: 'Referenze',
      Declaration: 'Dichiarazione',
      'Leadership Activities': 'Attività di leadership',
      'Custom Section': 'Sezione personalizzata',
    },
    levels: { Expert: 'Esperto', Advanced: 'Avanzato', Intermediate: 'Intermedio', Beginner: 'Principiante', Native: 'Madrelingua', Fluent: 'Fluente' },
  },
  Dutch: {
    label: 'Dutch',
    titles: {
      Summary: 'Samenvatting',
      'Career Vision': 'Carrièrevisie',
      'Professional Summary': 'Professioneel profiel',
      Profile: 'Profiel',
      Education: 'Opleiding',
      'Professional Experience': 'Werkervaring',
      Experience: 'Ervaring',
      'Work Experience': 'Werkervaring',
      Internship: 'Stages',
      Skills: 'Vaardigheden',
      'Skill Set': 'Vaardighedenoverzicht',
      Languages: 'Talen',
      Certificates: 'Certificaten',
      Certifications: 'Certificeringen',
      Interests: 'Interesses',
      'Area of Interest': 'Interessegebieden',
      Projects: 'Projecten',
      Courses: 'Cursussen',
      Awards: 'Prijzen',
      Organisations: 'Organisaties',
      Publications: 'Publicaties',
      References: 'Referenties',
      Declaration: 'Verklaring',
      'Leadership Activities': 'Leiderschapsactiviteiten',
      'Custom Section': 'Aangepaste sectie',
    },
    levels: { Expert: 'Expert', Advanced: 'Gevorderd', Intermediate: 'Gemiddeld', Beginner: 'Beginner', Native: 'Moedertaal', Fluent: 'Vloeiend' },
  },
};

export const OFFLINE_TRANSLATE_LANGS = Object.keys(PACKS);

export function translateResumeOffline(
  content: ResumeContent,
  design: Design,
  languageLabel: string,
): { content: ResumeContent; design: Design } {
  const nextContent: ResumeContent = {
    personal: { ...content.personal },
    links: content.links.map((l) => ({ ...l })),
    sections: content.sections.map((s) => ({
      ...s,
      entries: s.entries.map((e) => ({ ...e })),
    })),
  };
  const nextDesign: Design = {
    ...design,
    language: languageLabel,
    sectionOptions: {
      ...design.sectionOptions,
      summary: { ...design.sectionOptions.summary },
      skills: { ...design.sectionOptions.skills },
      interests: { ...design.sectionOptions.interests },
      certificates: { ...design.sectionOptions.certificates },
      languages: { ...design.sectionOptions.languages },
      education: { ...design.sectionOptions.education },
      experience: { ...design.sectionOptions.experience },
      declaration: { ...design.sectionOptions.declaration },
    },
  };
  const pack = PACKS[languageLabel];
  if (!pack) return { content: nextContent, design: nextDesign };

  for (const s of nextContent.sections) {
    const byTitle = pack.titles[s.title.trim()];
    if (byTitle) s.title = byTitle;
    else if (s.customName && pack.titles[s.customName.trim()]) s.title = pack.titles[s.customName.trim()];
    for (const e of s.entries) {
      if (e.subtitle && pack.levels[e.subtitle.trim()]) e.subtitle = pack.levels[e.subtitle.trim()];
    }
  }
  return { content: nextContent, design: nextDesign };
}
