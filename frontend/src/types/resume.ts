export type SectionType =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'languages'
  | 'certifications'
  | 'projects'
  | 'awards'
  | 'achievements'
  | 'life_philosophy'
  | 'books'
  | 'interests'
  | 'quotes'
  | 'my_time'
  | 'strengths'
  | 'volunteer'
  | 'publications'
  | 'courses';

export type TemplateId =
  | 'double-column'
  | 'ivy-league'
  | 'modern'
  | 'creative'
  | 'elegant'
  | 'timeline';

export type FontId =
  | 'inter'
  | 'georgia'
  | 'playfair'
  | 'montserrat'
  | 'merriweather'
  | 'lato';

export interface ResumeSectionItem {
  id: string;
  [key: string]: unknown;
}

export interface ResumeSection {
  id: string;
  type: SectionType;
  title: string;
  visible: boolean;
  items: ResumeSectionItem[];
}

export interface ResumeData {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  jobTitle: string;
  sections: ResumeSection[];
}

export interface BuilderSettings {
  template: TemplateId;
  font: FontId;
  accentColor: string;
}

export interface StrengthDimension {
  label: string;
  score: number;
  max: number;
  tip: string;
}

export interface StrengthBreakdown {
  total: number;
  dimensions: StrengthDimension[];
}

export const FONT_MAP: Record<FontId, string> = {
  inter: "'Inter', sans-serif",
  georgia: "Georgia, serif",
  playfair: "'Playfair Display', serif",
  montserrat: "'Montserrat', sans-serif",
  merriweather: "'Merriweather', serif",
  lato: "'Lato', sans-serif",
};

export const TEMPLATE_LABELS: Record<TemplateId, string> = {
  'double-column': 'Double Column',
  'ivy-league': 'Ivy League',
  'modern': 'Modern',
  'creative': 'Creative',
  'elegant': 'Elegant',
  'timeline': 'Timeline',
};

export const FONT_LABELS: Record<FontId, string> = {
  inter: 'Inter',
  georgia: 'Georgia',
  playfair: 'Playfair',
  montserrat: 'Montserrat',
  merriweather: 'Merriweather',
  lato: 'Lato',
};

export const SECTION_LABELS: Record<SectionType, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  languages: 'Languages',
  certifications: 'Certifications',
  projects: 'Projects',
  awards: 'Awards',
  achievements: 'Achievements',
  life_philosophy: 'Life Philosophy',
  books: 'Books I Love',
  interests: 'Interests',
  quotes: 'My Quotes',
  my_time: 'My Time',
  strengths: 'Strengths',
  volunteer: 'Volunteer Work',
  publications: 'Publications',
  courses: 'Courses',
};

export function createDefaultResumeData(): ResumeData {
  return {
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    website: '',
    jobTitle: '',
    sections: [
      {
        id: 'summary-1',
        type: 'summary',
        title: 'Professional Summary',
        visible: true,
        items: [{ id: 'summary-item-1', text: '' }],
      },
      {
        id: 'experience-1',
        type: 'experience',
        title: 'Work Experience',
        visible: true,
        items: [],
      },
      {
        id: 'education-1',
        type: 'education',
        title: 'Education',
        visible: true,
        items: [],
      },
      {
        id: 'skills-1',
        type: 'skills',
        title: 'Skills',
        visible: true,
        items: [],
      },
    ],
  };
}
