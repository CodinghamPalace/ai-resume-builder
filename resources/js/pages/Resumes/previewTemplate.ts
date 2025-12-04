export interface PreviewPersonalInfo {
    first_name?: string;
    last_name?: string;
    job_title?: string;
    address?: string;
    phone?: string;
    email?: string;
    summary?: string;
}

export interface PreviewExperience {
    positionTitle?: string;
    companyName?: string;
    city?: string;
    region?: string;
    startDate?: string;
    endDate?: string;
    isCurrent?: boolean;
    summary?: string;
    listStyle?: 'bulleted' | 'numbered' | 'plain';
}

export interface PreviewEducation {
    institutionName?: string;
    degree?: string;
    major?: string;
    city?: string;
    region?: string;
    startDate?: string;
    endDate?: string;
    description?: string;
}

export interface PreviewSkill {
    name?: string;
    level?: number;
}

type PreparedExperience = {
    positionTitle: string;
    location: string;
    range: string;
    lines: string[];
    listStyle: 'bulleted' | 'numbered' | 'plain';
};

export const PALETTE: Array<{ id: number; hex: string }> = [
    { id: 1, hex: '#ef4444' },
    { id: 2, hex: '#3b82f6' },
    { id: 3, hex: '#10b981' },
    { id: 4, hex: '#8b5cf6' },
    { id: 5, hex: '#f59e0b' },
    { id: 6, hex: '#ec4899' },
    { id: 7, hex: '#0ea5e9' },
    { id: 8, hex: '#6366f1' },
    { id: 9, hex: '#14b8a6' },
    { id: 10, hex: '#f97316' },
    { id: 11, hex: '#22c55e' },
    { id: 12, hex: '#a855f7' },
];

const sampleSummary =
    'Highly skilled professional with 3+ years of experience delivering complex web applications. Passionate about creating user-centric, responsive products.';

const fallbackSkills: PreviewSkill[] = [
    { name: 'React', level: 5 },
    { name: 'TypeScript', level: 4 },
    { name: 'Node.js', level: 4 },
    { name: 'Design Systems', level: 3 },
];

const LIST_PREFIX_PATTERN = /^\s*(?:[-*•+]\s*|\d+[.)]\s*)+/;

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const formatInlineText = (value: string): string => {
    if (!value) {
        return '';
    }

    const escaped = escapeHtml(value);

    const allowUnderline = escaped
        .replace(/&lt;u&gt;/gi, '<u>')
        .replace(/&lt;\/u&gt;/gi, '</u>');

    const boldFormatted = allowUnderline.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const italicFormatted = boldFormatted.replace(/_(.+?)_/g, '<em>$1</em>');

    return italicFormatted;
};

const formatDate = (value?: string): string => {
    if (!value) {
        return '';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
    });
};

const fallbackExperiences: PreviewExperience[] = [
    {
        positionTitle: 'Full Stack Frontend Developer',
        companyName: 'Amazon',
        city: 'Charlotte',
        region: 'NC',
        startDate: '2024-06-01',
        endDate: '2024-06-29',
        summary: [
            'Developed and maintained complex web applications using modern frontend stacks.',
            'Implemented responsive designs and ensured consistent cross-browser experiences.',
            'Collaborated with product and backend teams to translate requirements into features.',
            'Utilized agile methodologies to manage project timelines and deliverables.',
            'Conducted testing and debugging to maintain high quality and performance.',
        ].join('\n'),
        listStyle: 'bulleted',
    },
];

const fallbackEducations: PreviewEducation[] = [
    {
        institutionName: 'University of New York',
        degree: 'Master in Computer Science',
        startDate: '2022-09-01',
        endDate: '2024-05-15',
        description: 'Graduated with honors while supporting the Human Computer Interaction Lab as a research assistant.',
    },
    {
        institutionName: 'MIT University',
        degree: 'Bachelor of Information Technology',
        startDate: '2018-09-01',
        endDate: '2022-05-01',
        description: 'Led capstone project on scalable cloud infrastructure and organized the annual developer conference.',
    },
];

const bulletPointsFrom = (value?: string): string[] => {
    if (!value) {
        return [];
    }

    return value
        .split(/\r?\n/)
        .map((entry) => entry.replace(LIST_PREFIX_PATTERN, '').trim())
        .filter((entry) => entry.length > 0)
        .map((entry) => formatInlineText(entry));
};

const buildExperienceMarkup = (experiences: PreviewExperience[], accentHex: string): string => {
    const prepared = experiences.reduce<PreparedExperience[]>((accumulator, experience) => {
        const positionTitle = experience.positionTitle?.trim() ?? '';
        const companyName = experience.companyName?.trim() ?? '';
        const city = experience.city?.trim() ?? '';
        const region = experience.region?.trim() ?? '';
        const startDate = experience.startDate?.trim() ?? '';
        const endDate = experience.endDate?.trim() ?? '';
        const isCurrent = Boolean(experience.isCurrent);
        const summary = experience.summary ?? '';
        const listStyle = experience.listStyle ?? 'bulleted';
        const lines = bulletPointsFrom(summary);

        const hasPrimaryContent =
            [positionTitle, companyName, city, region].some((entry) => entry.length > 0) || lines.length > 0;

        if (!hasPrimaryContent) {
            return accumulator;
        }

        const locationParts = [companyName, [city, region].filter(Boolean).join(', ')].filter(Boolean);
        const rangeParts = [formatDate(startDate), isCurrent ? 'Present' : formatDate(endDate)].filter(Boolean);

        accumulator.push({
            positionTitle: escapeHtml(positionTitle),
            location: locationParts.map(escapeHtml).join(' · '),
            range: rangeParts.join(' – '),
            lines,
            listStyle,
        });

        return accumulator;
    }, []);

    const source =
        prepared.length > 0
            ? prepared
            : fallbackExperiences.reduce<PreparedExperience[]>((accumulator, experience) => {
                  const positionTitle = experience.positionTitle?.trim() ?? '';
                  const companyName = experience.companyName?.trim() ?? '';
                  const city = experience.city?.trim() ?? '';
                  const region = experience.region?.trim() ?? '';
                  const startDate = experience.startDate?.trim() ?? '';
                  const endDate = experience.endDate?.trim() ?? '';
                  const listStyle = experience.listStyle ?? 'bulleted';
                  const lines = bulletPointsFrom(experience.summary);

                  const locationParts = [companyName, [city, region].filter(Boolean).join(', ')].filter(Boolean);
                  const rangeParts = [formatDate(startDate), formatDate(endDate)].filter(Boolean);

                  accumulator.push({
                      positionTitle: escapeHtml(positionTitle),
                      location: locationParts.map(escapeHtml).join(' · '),
                      range: rangeParts.join(' – '),
                      lines,
                      listStyle,
                  });

                  return accumulator;
              }, []);

    return source
        .map((experience) => {
            const content = (() => {
                if (!experience.lines.length) {
                    return '';
                }

                if (experience.listStyle === 'plain') {
                    return `
                        <div style="margin:12px 0 0;font-size:12px;color:#374151;line-height:1.6;">
                            ${experience.lines
                                .map((line, index) => `<p style="margin:${index === 0 ? 0 : 6}px 0 0;">${line}</p>`)
                                .join('')}
                        </div>
                    `;
                }

                const isNumbered = experience.listStyle === 'numbered';
                const tag = isNumbered ? 'ol' : 'ul';
                const listStyleType = isNumbered ? 'decimal' : 'disc';

                return `
                    <${tag} style="margin:12px 0 0;padding-left:20px;font-size:12px;color:#374151;line-height:1.6;list-style-type:${listStyleType};">
                        ${experience.lines.map((line) => `<li>${line}</li>`).join('')}
                    </${tag}>
                `;
            })();

            return `
                <div style="margin-top:16px;">
                    <div style="font-size:13px;font-weight:700;color:${accentHex};">${experience.positionTitle}</div>
                    <div style="display:flex;justify-content:space-between;font-size:12px;color:#6b7280;margin-top:2px;gap:12px;">
                        <span>${experience.location}</span>
                        <span>${experience.range}</span>
                    </div>
                    ${content}
                </div>
            `;
        })
        .join('');
};

export const buildPreviewHtml = (
    info: PreviewPersonalInfo,
    accentHex: string,
    experiences: PreviewExperience[] = [],
    educations: PreviewEducation[] = [],
    skills: PreviewSkill[] = [],
): string => {
    const first = info.first_name?.trim() ?? '';
    const last = info.last_name?.trim() ?? '';
    const fullName = `${first} ${last}`.trim() || 'Your Name';
    const jobTitle = info.job_title?.trim() || 'Job Title';
    const address = info.address?.trim() || 'Add your address';
    const phone = info.phone?.trim() || '000 000 0000';
    const email = info.email?.trim() || 'email@example.com';
    const summary = info.summary?.trim() || sampleSummary;
    const summaryHtml = summary
        .split(/\r?\n/)
        .map((line) => formatInlineText(line.trim()))
        .filter((line) => line.length > 0)
        .join('<br />');

    const fullNameLength = fullName.length;
    const jobTitleLength = jobTitle.length;
    const addressLength = address.length;

    const nameFontSize = fullNameLength > 48 ? 20 : fullNameLength > 36 ? 24 : fullNameLength > 28 ? 26 : 30;
    const jobFontSize = jobTitleLength > 90 ? 13 : jobTitleLength > 70 ? 14 : 16;
    const addressFontSize = addressLength > 140 ? 11 : addressLength > 90 ? 12 : 13;

    const experienceMarkup = buildExperienceMarkup(experiences, accentHex);
    const educationMarkup = buildEducationMarkup(educations, accentHex);
    const skillsMarkup = buildSkillsMarkup(skills, accentHex);

    const printStyles = `
        <style>
            @page {
                size: legal;
                margin: 12mm;
            }
            @media print {
                html, body {
                    margin: 0 !important;
                    padding: 0 !important;
                    background: #f3f4f6 !important;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .resume-print-shell {
                    width: 100% !important;
                    padding: 0 !important;
                    margin: 0 auto !important;
                    display: flex;
                    justify-content: center;
                }
                .resume-print-wrapper {
                    width: 7.5in !important;
                    max-width: 100% !important;
                    transform: none !important;
                }
                .resume-print-body {
                    padding: 0 32px 28px !important;
                }
                .resume-print-section {
                    page-break-inside: avoid;
                    margin-top: 24px !important;
                }
                .resume-print-section:first-of-type {
                    margin-top: 18px !important;
                }
                .resume-print-section:last-of-type {
                    page-break-after: avoid;
                }
            }
        </style>
    `;

    return `
        ${printStyles}
        <div class="resume-print-shell" style="width:100%;display:flex;justify-content:center;">
            <div class="resume-print-wrapper" style="font-family:system-ui,-apple-system,'Segoe UI',Arial,sans-serif;color:#1f2937;width:480px;margin:0 auto;box-sizing:border-box;">
                <div style="height:24px;background:${accentHex};border-radius:6px 6px 0 0;"></div>
                <header class="resume-print-section resume-print-header" style="padding:32px 40px 24px;text-align:center;border:1px solid #e5e7eb;border-top:none;border-bottom:none;word-break:break-word;">
                <h1 style="margin:0;font-size:${nameFontSize}px;font-weight:700;color:${accentHex};letter-spacing:0.5px;word-break:break-word;">${escapeHtml(fullName)}</h1>
                <p style="margin:12px 0 8px;font-size:${jobFontSize}px;font-weight:600;color:#1f2937;word-break:break-word;">${escapeHtml(jobTitle)}</p>
                <p style="margin:0;font-size:${addressFontSize}px;color:#6b7280;word-break:break-word;">${escapeHtml(address)}</p>
                </header>
                <div class="resume-print-body" style="padding:0 40px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px;">
                    <div class="resume-print-section" style="height:2px;background:${accentHex};margin-bottom:10px;"></div>
                    <div class="resume-print-section" style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;color:${accentHex};">
                        <span>${escapeHtml(phone)}</span>
                        <span>${escapeHtml(email)}</span>
                    </div>
                    <section class="resume-print-section" style="margin-top:28px;">
                    <p style="margin:0;font-size:12px;line-height:1.7;color:#374151;text-align:justify;">${summaryHtml}</p>
                    </section>
                    <section class="resume-print-section" style="margin-top:32px;">
                    <h2 style="margin:0;font-size:14px;font-weight:700;color:${accentHex};text-transform:uppercase;letter-spacing:1px;text-align:center;">
                        Professional Experience
                    </h2>
                    <div style="height:2px;background:${accentHex};margin:10px auto 0;width:60%;"></div>
                    ${experienceMarkup}
                    </section>
                    <section class="resume-print-section" style="margin-top:32px;">
                    <h2 style="margin:0;font-size:14px;font-weight:700;color:${accentHex};text-transform:uppercase;letter-spacing:1px;text-align:center;">
                        Education
                    </h2>
                    <div style="height:2px;background:${accentHex};margin:10px auto 0;width:60%;"></div>
                    ${educationMarkup}
                    </section>
                    <section class="resume-print-section" style="margin-top:32px;">
                    <h2 style="margin:0;font-size:14px;font-weight:700;color:${accentHex};text-transform:uppercase;letter-spacing:1px;text-align:center;">
                        Skills
                    </h2>
                    <div style="height:2px;background:${accentHex};margin:10px auto 0;width:60%;"></div>
                    ${skillsMarkup}
                    </section>
                </div>
            </div>
        </div>
    `;
};

type PreparedEducation = {
    institution: string;
    details: string;
    range: string;
    description?: string;
};

type PreparedSkill = {
    name: string;
    level: number;
    percentage: number;
};

const buildEducationMarkup = (educations: PreviewEducation[], accentHex: string): string => {
    const prepared = educations.reduce<PreparedEducation[]>((accumulator, education) => {
        const institution = education.institutionName?.trim() ?? '';
        const degree = education.degree?.trim() ?? '';
        const major = education.major?.trim() ?? '';
        const city = education.city?.trim() ?? '';
        const region = education.region?.trim() ?? '';
        const startDate = education.startDate?.trim() ?? '';
        const endDate = education.endDate?.trim() ?? '';
        const description = education.description?.trim() ?? '';

        const hasPrimaryContent = [institution, degree, major, city, region, description].some(
            (entry) => entry.length > 0,
        );

        if (!hasPrimaryContent) {
            return accumulator;
        }

        const locationParts = [city, region].filter((entry) => entry.length > 0);
        const details = [degree, major, locationParts.join(', ')].filter((entry) => entry.length > 0).join(' · ');
        const rangeParts = [formatDate(startDate), formatDate(endDate)].filter((entry) => entry.length > 0);

        accumulator.push({
            institution: escapeHtml(institution),
            details: details.length > 0 ? escapeHtml(details) : 'Academic Program',
            range: rangeParts.join(' – '),
            description: description.length > 0 ? formatInlineText(description) : undefined,
        });

        return accumulator;
    }, []);

    const source =
        prepared.length > 0
            ? prepared
            : fallbackEducations.reduce<PreparedEducation[]>((accumulator, education) => {
                  const locationParts = [education.city ?? '', education.region ?? ''].filter((entry) => entry.length > 0);
                  const details = [education.degree ?? '', education.major ?? '', locationParts.join(', ')]
                      .filter((entry) => entry.length > 0)
                      .join(' · ');

                  accumulator.push({
                      institution: escapeHtml(education.institutionName ?? ''),
                      details: details.length > 0 ? escapeHtml(details) : 'Academic Program',
                      range: [formatDate(education.startDate), formatDate(education.endDate)]
                          .filter((entry) => entry.length > 0)
                          .join(' – '),
                      description: education.description ? formatInlineText(education.description) : undefined,
                  });

                  return accumulator;
              }, []);

    return source
        .map((education) => {
            const descriptionMarkup = education.description
                ? `<p style="margin:6px 0 0;font-size:12px;color:#4b5563;line-height:1.6;">${education.description}</p>`
                : '';

            return `
                <div style="margin-top:16px;">
                    <div style="font-size:13px;font-weight:700;color:${accentHex};">${education.institution}</div>
                    <div style="display:flex;justify-content:space-between;font-size:12px;color:#6b7280;margin-top:2px;gap:12px;">
                        <span>${education.details}</span>
                        <span>${education.range}</span>
                    </div>
                    ${descriptionMarkup}
                </div>
            `;
        })
        .join('');
};

const buildSkillsMarkup = (skills: PreviewSkill[], accentHex: string): string => {
    const normalizeLevel = (value?: number): number => {
        if (typeof value !== 'number' || Number.isNaN(value)) {
            return 0;
        }
        return Math.min(5, Math.max(0, Math.round(value)));
    };

    const prepared = skills.reduce<PreparedSkill[]>((accumulator, skill) => {
        const name = skill.name?.trim() ?? '';
        const level = normalizeLevel(skill.level);

        if (!name && level === 0) {
            return accumulator;
        }

        const safeName = name ? escapeHtml(name) : 'Skill';
        const percentage = Math.max(0, Math.min(100, Math.round((level / 5) * 100)));

        accumulator.push({ name: safeName, level, percentage });
        return accumulator;
    }, []);

    const source = prepared.length > 0
        ? prepared
        : fallbackSkills.map((skill) => {
              const level = normalizeLevel(skill.level);
              return {
                  name: escapeHtml(skill.name ?? 'Skill'),
                  level,
                  percentage: Math.max(0, Math.min(100, Math.round((level / 5) * 100))),
              };
          });

    if (!source.length) {
        return `
            <div style="margin-top:16px;font-size:12px;color:#6b7280;text-align:center;">
                Add skills to showcase your strengths.
            </div>
        `;
    }

    return `
        <div style="margin-top:20px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;font-size:12px;color:#374151;">
            ${source
                .map(
                    (skill) => `
                        <div style="display:flex;flex-direction:column;gap:6px;">
                            <span style="font-weight:600;color:#111827;">${skill.name}</span>
                            <div style="height:10px;border-radius:999px;background:#f3f4f6;overflow:hidden;">
                                <div style="height:100%;width:${skill.percentage}%;background:${accentHex};border-radius:999px;"></div>
                            </div>
                        </div>
                    `,
                )
                .join('')}
        </div>
    `;
};