// Section types (D-068). One table for the schema docs, validation, the
// renderer, the .docx and the editor.
//
// - type:        fixed, machine-readable; also the section's id in the markup
// - atsHeading:  what ATS outputs always print (designed outputs print the
//                variant's display label instead)
// - required:    must-have sections; hiding one from a variant warns
// - region:      where a two-column layout places it ("main" or "side")
// - store:       the library key holding its items (null: section-specific)
// - suggestions: display labels the editor offers

export const SECTION_TYPES = {
  summary: { atsHeading: "Summary", required: false, region: "main", store: "summaries", suggestions: ["Summary", "Profile", "About", "Mission"] },
  experience: { atsHeading: "Experience", required: true, region: "main", store: "work", suggestions: ["Experience", "Work Experience", "Career", "Where I've Worked"] },
  projects: { atsHeading: "Projects", required: false, region: "main", store: "projects", suggestions: ["Projects", "Selected Work", "Side Projects"] },
  education: { atsHeading: "Education", required: true, region: "side", store: "education", suggestions: ["Education", "Education & Training"] },
  skills: { atsHeading: "Skills", required: false, region: "side", store: "skills", suggestions: ["Skills", "Areas of Expertise", "Skills & Expertise", "Core Competencies"] },
  tools: { atsHeading: "Technical Skills", required: false, region: "side", store: "tools", suggestions: ["Tools", "Toolkit", "Technical Skills"] },
  certifications: { atsHeading: "Certifications", required: false, region: "side", store: "certifications", suggestions: ["Certifications", "Licenses & Certifications"] },
  development: { atsHeading: "Professional Development", required: false, region: "side", store: "development", suggestions: ["Professional Development", "Courses", "Learning"] },
  awards: { atsHeading: "Awards", required: false, region: "side", store: "awards", suggestions: ["Awards", "Honors", "Recognition"] },
  custom: { atsHeading: "Additional Information", required: false, region: "main", store: "customSections", suggestions: [] },
};

export const SECTION_TYPE_NAMES = Object.keys(SECTION_TYPES);
export const REQUIRED_SECTIONS = SECTION_TYPE_NAMES.filter((t) => SECTION_TYPES[t].required);

/** The heading an output prints: ATS outputs use the fixed one, designed outputs the label. */
export const headingFor = (section, profile) => (profile === "ats" ? SECTION_TYPES[section.type].atsHeading : section.heading);
