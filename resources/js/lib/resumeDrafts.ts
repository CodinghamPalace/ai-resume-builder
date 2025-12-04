import type {
    PreviewEducation,
    PreviewExperience,
    PreviewPersonalInfo,
    PreviewSkill,
} from '@/pages/Resumes/previewTemplate';

const STORAGE_PREFIX = 'arb:resume-draft:';

type DraftBase = {
    id?: number;
    order?: number | null;
};

export type DraftPersonalInfo = PreviewPersonalInfo;

export type DraftExperience = DraftBase & {
    position_title: string;
    company_name: string;
    city: string;
    region: string;
    start_date: string;
    end_date: string;
    summary: string;
    isCurrent: boolean;
    listStyle: 'bulleted' | 'numbered' | 'plain';
};

export type DraftEducation = DraftBase & {
    institution_name: string;
    degree: string;
    major: string;
    city: string;
    region: string;
    start_date: string;
    end_date: string;
    description: string;
    gpa: string;
};

export type DraftSkill = DraftBase & {
    skill_name: string;
    proficiency_level: number;
    category: string;
};

export type ResumeDraftPayload = {
    personalInfo?: DraftPersonalInfo;
    experiences?: DraftExperience[];
    educations?: DraftEducation[];
    skills?: DraftSkill[];
    updatedAt?: string;
};

type DraftSection = keyof ResumeDraftPayload;

const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const storageKey = (resumeId: number) => `${STORAGE_PREFIX}${resumeId}`;

export function readResumeDraft(resumeId: number): ResumeDraftPayload | null {
    if (!isBrowser()) {
        return null;
    }

    const raw = window.localStorage.getItem(storageKey(resumeId));
    if (!raw) {
        return null;
    }

    try {
        return JSON.parse(raw) as ResumeDraftPayload;
    } catch {
        return null;
    }
}

export function readDraftSection<T extends DraftSection>(resumeId: number, section: T): ResumeDraftPayload[T] | undefined {
    return readResumeDraft(resumeId)?.[section];
}

export function writeDraftSection<T extends DraftSection>(resumeId: number, section: T, value: ResumeDraftPayload[T]): void {
    if (!isBrowser()) {
        return;
    }

    const key = storageKey(resumeId);
    const current = readResumeDraft(resumeId) ?? {};

    const shouldRemove =
        value === undefined ||
        value === null ||
        (Array.isArray(value) && value.length === 0);

    if (shouldRemove) {
        delete current[section];
    } else {
        current[section] = value;
    }

    if (Object.keys(current).length === 0) {
        window.localStorage.removeItem(key);
        return;
    }

    current.updatedAt = new Date().toISOString();
    window.localStorage.setItem(key, JSON.stringify(current));
}

export function clearDraftSections(resumeId: number, sections?: DraftSection[]): void {
    if (!isBrowser()) {
        return;
    }

    if (!sections || sections.length === 0) {
        window.localStorage.removeItem(storageKey(resumeId));
        return;
    }

    const current = readResumeDraft(resumeId);
    if (!current) {
        return;
    }

    sections.forEach((section) => delete current[section]);

    const remainingKeys = Object.keys(current).filter((key) => key !== 'updatedAt');
    if (remainingKeys.length === 0) {
        window.localStorage.removeItem(storageKey(resumeId));
        return;
    }

    current.updatedAt = new Date().toISOString();
    window.localStorage.setItem(storageKey(resumeId), JSON.stringify(current));
}

const experienceDraftToPreview = (experience: DraftExperience): PreviewExperience => {
    const hasEndDate = (experience.end_date ?? '').trim().length > 0;

    return {
        positionTitle: experience.position_title ?? '',
        companyName: experience.company_name ?? '',
        city: experience.city ?? '',
        region: experience.region ?? '',
        startDate: experience.start_date ?? '',
        endDate: experience.end_date ?? '',
        isCurrent: Boolean(experience.isCurrent || !hasEndDate),
        summary: experience.summary ?? '',
        listStyle: experience.listStyle ?? 'bulleted',
    };
};

const educationDraftToPreview = (education: DraftEducation): PreviewEducation => ({
    institutionName: education.institution_name ?? '',
    degree: education.degree ?? '',
    major: education.major ?? '',
    city: education.city ?? '',
    region: education.region ?? '',
    startDate: education.start_date ?? '',
    endDate: education.end_date ?? '',
    description: education.description ?? '',
});

const skillDraftToPreview = (skill: DraftSkill): PreviewSkill => ({
    name: skill.skill_name ?? '',
    level: typeof skill.proficiency_level === 'number' ? skill.proficiency_level : 1,
});

export function draftPreviewSlices(resumeId: number): {
    experiences?: PreviewExperience[];
    educations?: PreviewEducation[];
    skills?: PreviewSkill[];
} {
    const draft = readResumeDraft(resumeId);
    if (!draft) {
        return {};
    }

    return {
        experiences: draft.experiences?.map(experienceDraftToPreview),
        educations: draft.educations?.map(educationDraftToPreview),
        skills: draft.skills?.map(skillDraftToPreview),
    };
}