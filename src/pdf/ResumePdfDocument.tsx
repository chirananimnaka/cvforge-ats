import React from 'react';
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { PdfTemplateId, ResumeData, SectionId } from '../types/resume';

interface Props {
  resume: ResumeData;
  template: PdfTemplateId;
}

const modernStyles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 32,
    paddingHorizontal: 38,
    fontFamily: 'Helvetica',
    fontSize: 9.8,
    lineHeight: 1.4,
    color: '#1e293b',
    backgroundColor: '#ffffff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#1e3a8a',
    paddingBottom: 12,
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 14,
  },
  name: {
    fontSize: 21,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    letterSpacing: 0.2,
  },
  headline: {
    fontSize: 11,
    color: '#1d4ed8',
    fontFamily: 'Helvetica-Bold',
    marginTop: 2,
    marginBottom: 6,
  },
  contactLine: {
    fontSize: 8.8,
    color: '#475569',
    lineHeight: 1.45,
  },
  photoWrapper: {
    width: 68,
    height: 68,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  photo: {
    width: 68,
    height: 68,
    objectFit: 'cover',
  },
  section: {
    marginBottom: 11,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 3,
    marginBottom: 6,
  },
  itemBlock: {
    marginBottom: 7,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  itemTitle: {
    fontSize: 10.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  itemMeta: {
    fontSize: 9,
    color: '#475569',
  },
  itemSub: {
    fontSize: 9.2,
    color: '#334155',
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 2.2,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 10,
    fontSize: 9.5,
    color: '#1d4ed8',
  },
  bulletText: {
    flex: 1,
    fontSize: 9.4,
    color: '#1e293b',
  },
  skillRow: {
    flexDirection: 'row',
    marginBottom: 3,
    flexWrap: 'wrap',
  },
  skillCategory: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.4,
    color: '#0f172a',
    marginRight: 4,
  },
  skillItems: {
    fontSize: 9.4,
    color: '#334155',
    flex: 1,
  },
});

const classicStyles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 30,
    paddingHorizontal: 38,
    fontFamily: 'Times-Roman',
    fontSize: 10.2,
    lineHeight: 1.38,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  headerCenter: {
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#111827',
    paddingBottom: 8,
    marginBottom: 12,
  },
  name: {
    fontSize: 20,
    fontFamily: 'Times-Bold',
    color: '#000000',
    letterSpacing: 0.4,
  },
  headline: {
    fontSize: 10.5,
    fontFamily: 'Times-Italic',
    color: '#374151',
    marginTop: 2,
  },
  contactLine: {
    fontSize: 9.2,
    color: '#1f2937',
    marginTop: 4,
  },
  section: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Times-Bold',
    color: '#000000',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    borderBottomWidth: 0.75,
    borderBottomColor: '#111827',
    paddingBottom: 2,
    marginBottom: 5,
  },
  itemBlock: {
    marginBottom: 6,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  itemTitle: {
    fontSize: 10.4,
    fontFamily: 'Times-Bold',
    color: '#000000',
  },
  itemMeta: {
    fontSize: 9.5,
    fontFamily: 'Times-Italic',
    color: '#374151',
  },
  itemSub: {
    fontSize: 9.8,
    fontFamily: 'Times-Italic',
    color: '#1f2937',
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 2,
    paddingLeft: 6,
  },
  bulletDot: {
    width: 10,
    fontSize: 9.5,
    color: '#000000',
  },
  bulletText: {
    flex: 1,
    fontSize: 9.8,
    color: '#111827',
  },
  skillRow: {
    flexDirection: 'row',
    marginBottom: 2.5,
    flexWrap: 'wrap',
  },
  skillCategory: {
    fontFamily: 'Times-Bold',
    fontSize: 9.8,
    color: '#000000',
    marginRight: 4,
  },
  skillItems: {
    fontSize: 9.8,
    color: '#111827',
    flex: 1,
  },
});

export const ResumePdfDocument: React.FC<Props> = ({ resume, template }) => {
  const isModern = template === 'modern-photo';
  const s = isModern ? modernStyles : classicStyles;
  const c = resume.contact;

  const contactItemsLine1 = [c.email, c.phone, c.location].filter(Boolean).join('  •  ');
  const contactItemsLine2 = [c.linkedin, c.github, c.website].filter(Boolean).join('  •  ');

  const canRenderPhoto =
    isModern &&
    resume.showPhoto &&
    Boolean(resume.photoDataUrl) &&
    !resume.photoDataUrl!.startsWith('data:image/svg+xml');

  const renderSection = (sectionId: SectionId) => {
    switch (sectionId) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <View key="summary" style={s.section}>
            <Text style={s.sectionTitle}>Professional Summary</Text>
            <Text style={s.bulletText}>{resume.summary.trim()}</Text>
          </View>
        );

      case 'experience':
        if (resume.experience.length === 0) return null;
        return (
          <View key="experience" style={s.section}>
            <Text style={s.sectionTitle}>Work Experience</Text>
            {resume.experience.map((exp) => (
              <View key={exp.id} style={s.itemBlock}>
                <View style={s.itemHeader}>
                  <Text style={s.itemTitle}>{exp.role}</Text>
                  <Text style={s.itemMeta}>
                    {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                  </Text>
                </View>
                <Text style={s.itemSub}>
                  {[exp.company, exp.location].filter(Boolean).join('  |  ')}
                </Text>
                {exp.bullets
                  .filter((b) => b.trim())
                  .map((bullet, idx) => (
                    <View key={idx} style={s.bulletRow}>
                      <Text style={s.bulletDot}>•</Text>
                      <Text style={s.bulletText}>{bullet.trim()}</Text>
                    </View>
                  ))}
              </View>
            ))}
          </View>
        );

      case 'projects':
        if (resume.projects.length === 0) return null;
        return (
          <View key="projects" style={s.section}>
            <Text style={s.sectionTitle}>Key Projects</Text>
            {resume.projects.map((proj) => (
              <View key={proj.id} style={s.itemBlock}>
                <View style={s.itemHeader}>
                  <Text style={s.itemTitle}>{proj.name}</Text>
                  {proj.link ? <Text style={s.itemMeta}>{proj.link}</Text> : null}
                </View>
                {proj.techStack ? <Text style={s.itemSub}>{proj.techStack}</Text> : null}
                {proj.bullets
                  .filter((b) => b.trim())
                  .map((bullet, idx) => (
                    <View key={idx} style={s.bulletRow}>
                      <Text style={s.bulletDot}>•</Text>
                      <Text style={s.bulletText}>{bullet.trim()}</Text>
                    </View>
                  ))}
              </View>
            ))}
          </View>
        );

      case 'skills':
        if (resume.skills.length === 0) return null;
        return (
          <View key="skills" style={s.section}>
            <Text style={s.sectionTitle}>Technical Skills</Text>
            {resume.skills.map((group) => (
              <View key={group.id} style={s.skillRow}>
                <Text style={s.skillCategory}>{group.category}:</Text>
                <Text style={s.skillItems}>{group.items.join(', ')}</Text>
              </View>
            ))}
          </View>
        );

      case 'education':
        if (resume.education.length === 0) return null;
        return (
          <View key="education" style={s.section}>
            <Text style={s.sectionTitle}>Education</Text>
            {resume.education.map((edu) => (
              <View key={edu.id} style={s.itemBlock}>
                <View style={s.itemHeader}>
                  <Text style={s.itemTitle}>{edu.degree}</Text>
                  <Text style={s.itemMeta}>{edu.graduationDate}</Text>
                </View>
                <Text style={s.itemSub}>
                  {[edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : '']
                    .filter(Boolean)
                    .join('  |  ')}
                </Text>
              </View>
            ))}
          </View>
        );

      case 'certifications':
        if (resume.certifications.filter((x) => x.trim()).length === 0) return null;
        return (
          <View key="certifications" style={s.section}>
            <Text style={s.sectionTitle}>Certifications</Text>
            {resume.certifications
              .filter((x) => x.trim())
              .map((cert, idx) => (
                <View key={idx} style={s.bulletRow}>
                  <Text style={s.bulletDot}>•</Text>
                  <Text style={s.bulletText}>{cert.trim()}</Text>
                </View>
              ))}
          </View>
        );
    }
  };

  return (
    <Document
      title={`${c.fullName || 'Resume'} — ATS Optimized CV`}
      author={c.fullName || 'CVForge ATS User'}
      creator="CVForge ATS (Local-First ATS Resume Optimizer)"
    >
      <Page size="A4" style={s.page}>
        {isModern ? (
          <View style={modernStyles.headerRow}>
            <View style={modernStyles.headerLeft}>
              <Text style={modernStyles.name}>{c.fullName || 'Your Name'}</Text>
              {c.headline ? <Text style={modernStyles.headline}>{c.headline}</Text> : null}
              {contactItemsLine1 ? <Text style={modernStyles.contactLine}>{contactItemsLine1}</Text> : null}
              {contactItemsLine2 ? <Text style={modernStyles.contactLine}>{contactItemsLine2}</Text> : null}
            </View>
            {canRenderPhoto ? (
              <View style={modernStyles.photoWrapper}>
                <Image src={resume.photoDataUrl!} style={modernStyles.photo} />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={classicStyles.headerCenter}>
            <Text style={classicStyles.name}>{c.fullName || 'Your Name'}</Text>
            {c.headline ? <Text style={classicStyles.headline}>{c.headline}</Text> : null}
            <Text style={classicStyles.contactLine}>
              {[contactItemsLine1, contactItemsLine2].filter(Boolean).join('  •  ')}
            </Text>
          </View>
        )}

        {resume.sectionOrder.map((sec) => renderSection(sec))}
      </Page>
    </Document>
  );
};
