import React from 'react';
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { PdfTemplateId, ResumeData, SectionId } from '../types/resume';

interface Props {
  resume: ResumeData;
  template: PdfTemplateId;
}

const executiveStyles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 30,
    paddingHorizontal: 0,
    fontFamily: 'Helvetica',
    fontSize: 9.6,
    lineHeight: 1.42,
    color: '#1e293b',
    backgroundColor: '#ffffff',
  },
  banner: {
    marginTop: -28,
    backgroundColor: '#0f172a',
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 38,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  bannerLeft: {
    flex: 1,
    paddingRight: 18,
  },
  name: {
    fontSize: 20,
    lineHeight: 1.2,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  headline: {
    fontSize: 10.8,
    lineHeight: 1.3,
    color: '#38bdf8',
    fontFamily: 'Helvetica-Bold',
    marginBottom: 8,
  },
  contactLine: {
    fontSize: 8.6,
    lineHeight: 1.45,
    color: '#cbd5e1',
  },
  photoWrapper: {
    width: 72,
    height: 72,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#38bdf8',
    backgroundColor: '#1e293b',
  },
  photo: {
    width: 72,
    height: 72,
    objectFit: 'cover',
  },
  body: {
    paddingHorizontal: 38,
  },
  summaryBox: {
    backgroundColor: '#f8fafc',
    borderLeftWidth: 3,
    borderLeftColor: '#0284c7',
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 3,
  },
  summaryText: {
    fontSize: 9.3,
    lineHeight: 1.42,
    color: '#334155',
  },
  section: {
    marginBottom: 13,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 3,
  },
  sectionAccentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0284c7',
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 10.2,
    lineHeight: 1.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  itemBlock: {
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 1.5,
  },
  itemTitle: {
    flex: 1,
    paddingRight: 10,
    fontSize: 10.2,
    lineHeight: 1.25,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  itemMeta: {
    flexShrink: 0,
    maxWidth: '40%',
    textAlign: 'right',
    fontSize: 8.8,
    lineHeight: 1.25,
    color: '#0369a1',
    fontFamily: 'Helvetica-Bold',
  },
  itemSub: {
    fontSize: 9.2,
    lineHeight: 1.3,
    color: '#475569',
    marginBottom: 3,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 2.5,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 10,
    fontSize: 9.5,
    color: '#0284c7',
  },
  bulletText: {
    flex: 1,
    fontSize: 9.3,
    lineHeight: 1.4,
    color: '#334155',
  },
  skillRow: {
    marginBottom: 4,
  },
  skillCategory: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.3,
    color: '#0f172a',
  },
  skillItems: {
    fontSize: 9.3,
    lineHeight: 1.4,
    color: '#334155',
  },
});

const modernStyles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 30,
    paddingHorizontal: 38,
    fontFamily: 'Helvetica',
    fontSize: 9.6,
    lineHeight: 1.42,
    color: '#1e293b',
    backgroundColor: '#ffffff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#4f46e5',
    paddingLeft: 14,
    paddingVertical: 4,
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 16,
  },
  name: {
    fontSize: 20,
    lineHeight: 1.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  headline: {
    fontSize: 10.6,
    lineHeight: 1.3,
    color: '#4f46e5',
    fontFamily: 'Helvetica-Bold',
    marginBottom: 6,
  },
  contactLine: {
    fontSize: 8.6,
    lineHeight: 1.45,
    color: '#475569',
  },
  photoWrapper: {
    width: 68,
    height: 68,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#c7d2fe',
  },
  photo: {
    width: 68,
    height: 68,
    objectFit: 'cover',
  },
  summaryText: {
    fontSize: 9.3,
    lineHeight: 1.42,
    color: '#1e293b',
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 10.2,
    lineHeight: 1.2,
    fontFamily: 'Helvetica-Bold',
    color: '#3730a3',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e7ff',
    paddingBottom: 3,
    marginBottom: 6,
  },
  itemBlock: {
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 1.5,
  },
  itemTitle: {
    flex: 1,
    paddingRight: 10,
    fontSize: 10.2,
    lineHeight: 1.25,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  itemMeta: {
    flexShrink: 0,
    maxWidth: '40%',
    textAlign: 'right',
    fontSize: 8.8,
    lineHeight: 1.25,
    color: '#4f46e5',
    fontFamily: 'Helvetica-Bold',
  },
  itemSub: {
    fontSize: 9.2,
    lineHeight: 1.3,
    color: '#475569',
    marginBottom: 3,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 2.3,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 10,
    fontSize: 9.5,
    color: '#4f46e5',
  },
  bulletText: {
    flex: 1,
    fontSize: 9.3,
    lineHeight: 1.4,
    color: '#1e293b',
  },
  skillRow: {
    marginBottom: 3.5,
  },
  skillCategory: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.3,
    color: '#0f172a',
  },
  skillItems: {
    fontSize: 9.3,
    lineHeight: 1.4,
    color: '#334155',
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
    paddingBottom: 9,
    marginBottom: 12,
  },
  name: {
    fontSize: 20,
    lineHeight: 1.2,
    fontFamily: 'Times-Bold',
    color: '#000000',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  headline: {
    fontSize: 10.5,
    lineHeight: 1.3,
    fontFamily: 'Times-Italic',
    color: '#374151',
    marginBottom: 4,
  },
  contactLine: {
    fontSize: 9.2,
    lineHeight: 1.4,
    color: '#1f2937',
  },
  summaryText: {
    fontSize: 9.8,
    lineHeight: 1.38,
    color: '#111827',
  },
  section: {
    marginBottom: 11,
  },
  sectionTitle: {
    fontSize: 11,
    lineHeight: 1.2,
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
    marginBottom: 7,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 1,
  },
  itemTitle: {
    flex: 1,
    paddingRight: 10,
    fontSize: 10.4,
    lineHeight: 1.25,
    fontFamily: 'Times-Bold',
    color: '#000000',
  },
  itemMeta: {
    flexShrink: 0,
    maxWidth: '40%',
    textAlign: 'right',
    fontSize: 9.5,
    lineHeight: 1.25,
    fontFamily: 'Times-Italic',
    color: '#374151',
  },
  itemSub: {
    fontSize: 9.8,
    lineHeight: 1.3,
    fontFamily: 'Times-Italic',
    color: '#1f2937',
    marginBottom: 2.5,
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
    lineHeight: 1.38,
    color: '#111827',
  },
  skillRow: {
    marginBottom: 2.5,
  },
  skillCategory: {
    fontFamily: 'Times-Bold',
    fontSize: 9.8,
    color: '#000000',
  },
  skillItems: {
    fontSize: 9.8,
    lineHeight: 1.38,
    color: '#111827',
  },
});

export const ResumePdfDocument: React.FC<Props> = ({ resume, template }) => {
  const isExecutive = template === 'executive-slate';
  const isModern = template === 'modern-photo';
  const s = isExecutive ? executiveStyles : isModern ? modernStyles : classicStyles;
  const c = resume.contact;

  const contactItemsLine1 = [c.email, c.phone, c.location].filter(Boolean).join('  •  ');
  const contactItemsLine2 = [c.linkedin, c.github, c.website].filter(Boolean).join('  •  ');

  // @react-pdf/renderer <Image> supports PNG and JPEG data URIs only (never SVG or WebP)
  const canRenderPhoto =
    (isExecutive || isModern) &&
    resume.showPhoto &&
    Boolean(resume.photoDataUrl) &&
    /^data:image\/(png|jpe?g);base64,/i.test(resume.photoDataUrl!);

  const renderSectionHeading = (title: string) => {
    if (isExecutive) {
      return (
        <View style={executiveStyles.sectionHeaderRow} minPresenceAhead={50}>
          <View style={executiveStyles.sectionAccentDot} />
          <Text style={executiveStyles.sectionTitle}>{title}</Text>
        </View>
      );
    }
    return (
      <Text style={s.sectionTitle} minPresenceAhead={50}>
        {title}
      </Text>
    );
  };

  const renderSection = (sectionId: SectionId) => {
    switch (sectionId) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <View key="summary" style={s.section}>
            {renderSectionHeading('Professional Summary')}
            {isExecutive ? (
              <View style={executiveStyles.summaryBox} wrap={false}>
                <Text style={s.summaryText}>{resume.summary.trim()}</Text>
              </View>
            ) : (
              <Text style={s.summaryText}>{resume.summary.trim()}</Text>
            )}
          </View>
        );

      case 'experience':
        if (resume.experience.length === 0) return null;
        return (
          <View key="experience" style={s.section}>
            {renderSectionHeading('Work Experience')}
            {resume.experience.map((exp) => (
              <View key={exp.id} style={s.itemBlock}>
                <View wrap={false} minPresenceAhead={30}>
                  <View style={s.itemHeader}>
                    <Text style={s.itemTitle}>{exp.role}</Text>
                    <Text style={s.itemMeta}>
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                    </Text>
                  </View>
                  {(exp.company || exp.location) && (
                    <Text style={s.itemSub}>
                      {[exp.company, exp.location].filter(Boolean).join('  |  ')}
                    </Text>
                  )}
                </View>
                {exp.bullets
                  .filter((b) => b.trim())
                  .map((bullet, idx) => (
                    <View key={idx} style={s.bulletRow} wrap={false}>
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
            {renderSectionHeading('Key Projects')}
            {resume.projects.map((proj) => (
              <View key={proj.id} style={s.itemBlock}>
                <View wrap={false} minPresenceAhead={30}>
                  <View style={s.itemHeader}>
                    <Text style={s.itemTitle}>{proj.name}</Text>
                    {proj.link ? <Text style={s.itemMeta}>{proj.link}</Text> : null}
                  </View>
                  {proj.techStack ? <Text style={s.itemSub}>{proj.techStack}</Text> : null}
                </View>
                {proj.bullets
                  .filter((b) => b.trim())
                  .map((bullet, idx) => (
                    <View key={idx} style={s.bulletRow} wrap={false}>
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
            {renderSectionHeading('Technical Skills')}
            {resume.skills.map((group) => (
              <View key={group.id} style={s.skillRow} wrap={false}>
                <Text style={s.skillItems}>
                  <Text style={s.skillCategory}>{group.category}: </Text>
                  {group.items.join(', ')}
                </Text>
              </View>
            ))}
          </View>
        );

      case 'education':
        if (resume.education.length === 0) return null;
        return (
          <View key="education" style={s.section}>
            {renderSectionHeading('Education')}
            {resume.education.map((edu) => (
              <View key={edu.id} style={s.itemBlock} wrap={false}>
                <View style={s.itemHeader}>
                  <Text style={s.itemTitle}>{edu.degree}</Text>
                  <Text style={s.itemMeta}>{edu.graduationDate}</Text>
                </View>
                {(edu.institution || edu.location || edu.gpa) && (
                  <Text style={s.itemSub}>
                    {[edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : '']
                      .filter(Boolean)
                      .join('  |  ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        );

      case 'certifications':
        if (resume.certifications.filter((x) => x.trim()).length === 0) return null;
        return (
          <View key="certifications" style={s.section}>
            {renderSectionHeading('Certifications')}
            {resume.certifications
              .filter((x) => x.trim())
              .map((cert, idx) => (
                <View key={idx} style={s.bulletRow} wrap={false}>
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
        {isExecutive ? (
          <>
            <View style={executiveStyles.banner} wrap={false}>
              <View style={executiveStyles.bannerLeft}>
                <Text style={executiveStyles.name}>{c.fullName || 'Your Name'}</Text>
                {c.headline ? <Text style={executiveStyles.headline}>{c.headline}</Text> : null}
                {contactItemsLine1 ? (
                  <Text style={executiveStyles.contactLine}>{contactItemsLine1}</Text>
                ) : null}
                {contactItemsLine2 ? (
                  <Text style={executiveStyles.contactLine}>{contactItemsLine2}</Text>
                ) : null}
              </View>
              {canRenderPhoto ? (
                <View style={executiveStyles.photoWrapper}>
                  <Image src={resume.photoDataUrl!} style={executiveStyles.photo} />
                </View>
              ) : null}
            </View>
            <View style={executiveStyles.body}>
              {resume.sectionOrder.map((sec) => renderSection(sec))}
            </View>
          </>
        ) : isModern ? (
          <>
            <View style={modernStyles.headerRow} wrap={false}>
              <View style={modernStyles.headerLeft}>
                <Text style={modernStyles.name}>{c.fullName || 'Your Name'}</Text>
                {c.headline ? <Text style={modernStyles.headline}>{c.headline}</Text> : null}
                {contactItemsLine1 ? (
                  <Text style={modernStyles.contactLine}>{contactItemsLine1}</Text>
                ) : null}
                {contactItemsLine2 ? (
                  <Text style={modernStyles.contactLine}>{contactItemsLine2}</Text>
                ) : null}
              </View>
              {canRenderPhoto ? (
                <View style={modernStyles.photoWrapper}>
                  <Image src={resume.photoDataUrl!} style={modernStyles.photo} />
                </View>
              ) : null}
            </View>
            {resume.sectionOrder.map((sec) => renderSection(sec))}
          </>
        ) : (
          <>
            <View style={classicStyles.headerCenter} wrap={false}>
              <Text style={classicStyles.name}>{c.fullName || 'Your Name'}</Text>
              {c.headline ? <Text style={classicStyles.headline}>{c.headline}</Text> : null}
              <Text style={classicStyles.contactLine}>
                {[contactItemsLine1, contactItemsLine2].filter(Boolean).join('  •  ')}
              </Text>
            </View>
            {resume.sectionOrder.map((sec) => renderSection(sec))}
          </>
        )}
      </Page>
    </Document>
  );
};
