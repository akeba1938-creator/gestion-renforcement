import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  BackendPageResponse,
  ContactPreferenceDto,
  DownloadedDocumentFile,
  InboxListQuery,
  InboxMessageDto,
  IssuedDocumentDto,
  MarkAllReadDto,
  PortalChildProfile,
  PortalDocumentsQuery,
  PortalOverviewData,
  UnreadCountDto,
  UpdateMyPreferenceRequestDto,
} from '../models/portal.model';
import { InboxDemoFallback, PortalDemoFallback } from './portal-demo-fallback.token';

const DEV_DEMO_TOKEN = 'demo-memory-token';

const DEMO_CHILDREN: readonly PortalChildProfile[] = [
  {
    id: 'stu-portal-001',
    matricule: 'DEMO-2026-101',
    firstName: 'Moussa',
    lastName: 'Diallo-Démo',
    fullName: 'Moussa Diallo-Démo',
    initials: 'MD',
    classRoomName: 'Terminale S2',
    classRoomCode: 'TS2',
    academicYearCode: '2026-2027',
    schoolName: 'Groupe Scolaire Démo',
    schoolCode: 'GSD-DKR-01',
    studentStatus: 'ACTIVE',
    birthDateIso: '2009-04-18',
    guardianName: 'Aminata Diallo (Parent Démo)',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0101',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
  },
  {
    id: 'stu-portal-002',
    matricule: 'DEMO-2026-204',
    firstName: 'Fatou',
    lastName: 'Diallo-Démo',
    fullName: 'Fatou Diallo-Démo',
    initials: 'FD',
    classRoomName: '3ème A',
    classRoomCode: '3A',
    academicYearCode: '2026-2027',
    schoolName: 'Groupe Scolaire Démo',
    schoolCode: 'GSD-DKR-01',
    studentStatus: 'ACTIVE',
    birthDateIso: '2012-09-05',
    guardianName: 'Aminata Diallo (Parent Démo)',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0204',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
  },
];

const DEMO_OVERVIEWS: Readonly<Record<string, PortalOverviewData>> = {
  'stu-portal-001': {
    periodLabel: 'Trimestre 1 · 2026–2027',
    birthDateIso: '2009-04-18',
    guardianName: 'Aminata Diallo (Parent Démo)',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0101',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
    recentAttendance: [
      {
        id: 'att-p-001',
        occurredAtIso: '2026-11-24T08:15:00Z',
        slotLabel: 'Matin (08h–12h)',
        subjectName: 'Mathématiques',
        status: 'LATE',
        lateMinutes: 12,
        detail: 'Retard transport scolaire signalé à l’accueil.',
      },
      {
        id: 'att-p-002',
        occurredAtIso: '2026-11-18T14:05:00Z',
        slotLabel: 'Après-midi (14h–17h)',
        subjectName: 'Physique-Chimie',
        status: 'ABSENT_JUSTIFIED',
        lateMinutes: null,
        detail: 'Certificat médical déposé au secrétariat (CERT-MED-2026-088).',
      },
    ],
    report: {
      schoolCode: 'GSD-DKR-01',
      schoolName: 'Groupe Scolaire Démo',
      studentId: 'stu-portal-001',
      studentMatricule: 'DEMO-2026-101',
      studentFirstName: 'Moussa',
      studentLastName: 'Diallo-Démo',
      studentStatus: 'ACTIVE',
      academicYearId: 'ay-2026-2027',
      academicYearCode: '2026-2027',
      classRoomId: 'cls-demo-ts2',
      classRoomCode: 'TS2',
      classRoomName: 'Terminale S2',
      gradeSummaries: [
        {
          reportCardId: 'rc-demo-001',
          academicYearId: 'ay-2026-2027',
          evaluationPeriodId: 'ep-demo-t1',
          classRoomId: 'cls-demo-ts2',
          studentId: 'stu-portal-001',
          gradingScale: 20,
          generalAverage: 15.4,
          classAverage: 12.85,
          minClassAverage: 8.4,
          maxClassAverage: 17.2,
          rankInClass: 3,
          classSize: 34,
          tiedRank: false,
          totalCoefficients: 24,
          mention: 'Tableau d’honneur',
          councilDecision: 'Félicitations du conseil de classe',
          homeroomAppreciation:
            'Élève sérieux, régulier et impliqué dans les travaux scientifiques.',
          directorAppreciation: 'Excellent trimestre, poursuivez vos efforts pour le baccalauréat.',
          status: 'LOCKED',
          subjects: [
            {
              subjectId: 'sub-math',
              subjectCode: 'MATH',
              subjectName: 'Mathématiques',
              coefficient: 6,
              averageScore: 16.5,
              classSubjectAverage: 12.4,
              rankInSubject: 2,
              evaluationCount: 4,
              teacherAppreciation: 'Raisonnement rigoureux et participation active.',
            },
            {
              subjectId: 'sub-pc',
              subjectCode: 'PC',
              subjectName: 'Physique-Chimie',
              coefficient: 6,
              averageScore: 15.25,
              classSubjectAverage: 12.1,
              rankInSubject: 4,
              evaluationCount: 3,
              teacherAppreciation: 'Très bonne maîtrise des exercices expérimentaux.',
            },
            {
              subjectId: 'sub-svt',
              subjectCode: 'SVT',
              subjectName: 'Sciences de la Vie et de la Terre',
              coefficient: 5,
              averageScore: 15.0,
              classSubjectAverage: 13.0,
              rankInSubject: 5,
              evaluationCount: 3,
              teacherAppreciation: 'Travail méthodique et synthèses claires.',
            },
            {
              subjectId: 'sub-philo',
              subjectCode: 'PHILO',
              subjectName: 'Philosophie',
              coefficient: 3,
              averageScore: 13.75,
              classSubjectAverage: 11.9,
              rankInSubject: 6,
              evaluationCount: 2,
              teacherAppreciation: 'Bonne analyse conceptuelle, approfondir les exemples.',
            },
            {
              subjectId: 'sub-en',
              subjectCode: 'ANG',
              subjectName: 'Anglais',
              coefficient: 4,
              averageScore: 15.5,
              classSubjectAverage: 13.8,
              rankInSubject: 3,
              evaluationCount: 3,
              teacherAppreciation: 'Expression orale fluide et vocabulaire précis.',
            },
          ],
        },
      ],
      attendanceSummary: {
        studentId: 'stu-portal-001',
        academicYearId: 'ay-2026-2027',
        evaluationPeriodId: 'ep-demo-t1',
        fromDate: '2026-10-01',
        toDate: '2026-11-26',
        totalSessions: 62,
        presentCount: 60,
        lateCount: 1,
        totalLateMinutes: 12,
        absentCount: 1,
        justifiedAbsenceCount: 1,
        unjustifiedAbsenceCount: 0,
        excusedCount: 0,
        attendanceRatePercent: 96.8,
      },
      financialSummary: {
        studentId: 'stu-portal-001',
        studentMatricule: 'DEMO-2026-101',
        studentFirstName: 'Moussa',
        studentLastName: 'Diallo-Démo',
        academicYearId: 'ay-2026-2027',
        totalGrossXof: 480000,
        totalDiscountXof: 30000,
        totalNetXof: 450000,
        totalPaidXof: 375000,
        totalBalanceXof: 75000,
        ledgerBalanceXof: 75000,
        issuedInvoiceCount: 3,
        overdueInstallmentCount: 1,
      },
      issuedDocumentsCount: 4,
      generatedAt: '2026-11-26T09:00:00Z',
    },
  },
  'stu-portal-002': {
    periodLabel: 'Trimestre 1 · 2026–2027',
    birthDateIso: '2012-09-05',
    guardianName: 'Aminata Diallo (Parent Démo)',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0204',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
    recentAttendance: [
      {
        id: 'att-p-003',
        occurredAtIso: '2026-11-20T08:10:00Z',
        slotLabel: 'Matin (08h–12h)',
        subjectName: 'Français',
        status: 'LATE',
        lateMinutes: 8,
        detail: 'Arrivée juste après la sonnerie de 8h.',
      },
    ],
    report: {
      schoolCode: 'GSD-DKR-01',
      schoolName: 'Groupe Scolaire Démo',
      studentId: 'stu-portal-002',
      studentMatricule: 'DEMO-2026-204',
      studentFirstName: 'Fatou',
      studentLastName: 'Diallo-Démo',
      studentStatus: 'ACTIVE',
      academicYearId: 'ay-2026-2027',
      academicYearCode: '2026-2027',
      classRoomId: 'cls-demo-3a',
      classRoomCode: '3A',
      classRoomName: '3ème A',
      gradeSummaries: [
        {
          reportCardId: 'rc-demo-002',
          academicYearId: 'ay-2026-2027',
          evaluationPeriodId: 'ep-demo-t1',
          classRoomId: 'cls-demo-3a',
          studentId: 'stu-portal-002',
          gradingScale: 20,
          generalAverage: 14.15,
          classAverage: 12.2,
          minClassAverage: 7.9,
          maxClassAverage: 16.4,
          rankInClass: 5,
          classSize: 32,
          tiedRank: false,
          totalCoefficients: 18,
          mention: 'Encouragements',
          councilDecision: 'Très bon trimestre — préparation BFEM sur la bonne voie',
          homeroomAppreciation: 'Bonne dynamique de travail et attitude exemplaire en classe.',
          directorAppreciation: 'Continuez sur cette lancée régulière.',
          status: 'LOCKED',
          subjects: [
            {
              subjectId: 'sub-fr-3',
              subjectCode: 'FR',
              subjectName: 'Français',
              coefficient: 4,
              averageScore: 15.2,
              classSubjectAverage: 12.6,
              rankInSubject: 3,
              evaluationCount: 4,
              teacherAppreciation: 'Expression écrite soignée et structurée.',
            },
            {
              subjectId: 'sub-math-3',
              subjectCode: 'MATH',
              subjectName: 'Mathématiques',
              coefficient: 4,
              averageScore: 13.5,
              classSubjectAverage: 11.7,
              rankInSubject: 7,
              evaluationCount: 4,
              teacherAppreciation: 'Progrès constants en géométrie.',
            },
            {
              subjectId: 'sub-hg-3',
              subjectCode: 'HG',
              subjectName: 'Histoire-Géographie',
              coefficient: 3,
              averageScore: 14.75,
              classSubjectAverage: 12.5,
              rankInSubject: 4,
              evaluationCount: 3,
              teacherAppreciation: 'Cartes et commentaires bien maîtrisés.',
            },
            {
              subjectId: 'sub-pc-3',
              subjectCode: 'PC',
              subjectName: 'Sciences Physiques',
              coefficient: 3,
              averageScore: 13.2,
              classSubjectAverage: 11.9,
              rankInSubject: 8,
              evaluationCount: 3,
              teacherAppreciation: 'Ensemble satisfaisant, relire les formules.',
            },
          ],
        },
      ],
      attendanceSummary: {
        studentId: 'stu-portal-002',
        academicYearId: 'ay-2026-2027',
        evaluationPeriodId: 'ep-demo-t1',
        fromDate: '2026-10-01',
        toDate: '2026-11-26',
        totalSessions: 66,
        presentCount: 65,
        lateCount: 1,
        totalLateMinutes: 8,
        absentCount: 0,
        justifiedAbsenceCount: 0,
        unjustifiedAbsenceCount: 0,
        excusedCount: 0,
        attendanceRatePercent: 98.5,
      },
      financialSummary: {
        studentId: 'stu-portal-002',
        studentMatricule: 'DEMO-2026-204',
        studentFirstName: 'Fatou',
        studentLastName: 'Diallo-Démo',
        academicYearId: 'ay-2026-2027',
        totalGrossXof: 360000,
        totalDiscountXof: 20000,
        totalNetXof: 340000,
        totalPaidXof: 340000,
        totalBalanceXof: 0,
        ledgerBalanceXof: 0,
        issuedInvoiceCount: 3,
        overdueInstallmentCount: 0,
      },
      issuedDocumentsCount: 3,
      generatedAt: '2026-11-26T09:00:00Z',
    },
  },
};

const DEMO_DOCUMENTS: readonly IssuedDocumentDto[] = [
  {
    id: 'doc-demo-001',
    documentNumber: 'CERT-2026-00142',
    verificationToken: 'VRF-CERT-00142',
    templateId: 'tpl-cert-scol',
    templateCode: 'CERT_SCOLARITE',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-001',
    studentFullName: 'Moussa Diallo-Démo',
    studentMatricule: 'DEMO-2026-101',
    enrollmentId: 'enr-demo-001',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-ts2',
    classRoomCode: 'TS2',
    classRoomName: 'Terminale S2',
    title: 'Certificat de scolarité 2026–2027',
    renderedBody: 'Atteste que Moussa Diallo-Démo est régulièrement inscrit en Terminale S2.',
    renderedFooter: 'Direction du Groupe Scolaire Démo — Dakar',
    contentType: 'application/pdf',
    fileName: 'certificat-scolarite-moussa-diallo-2026.pdf',
    fileSizeBytes: 148480,
    contentSha256: 'a1b2c3d4e5f6001',
    feeAmountXof: 0,
    issuedAt: '2026-10-12T10:30:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: '2027-07-31T23:59:59Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-002',
    documentNumber: 'BUL-2026-T1-101',
    verificationToken: 'VRF-BUL-T1-101',
    templateId: 'tpl-bul-t1',
    templateCode: 'BULLETIN_T1',
    documentType: 'SUCCESS_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-001',
    studentFullName: 'Moussa Diallo-Démo',
    studentMatricule: 'DEMO-2026-101',
    enrollmentId: 'enr-demo-001',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-ts2',
    classRoomCode: 'TS2',
    classRoomName: 'Terminale S2',
    title: 'Bulletin officiel & Tableau d’honneur — Trimestre 1',
    renderedBody: 'Moyenne générale : 15,40 / 20 — Rang : 3e / 34.',
    renderedFooter: 'Conseil de classe de Terminale S2',
    contentType: 'application/pdf',
    fileName: 'bulletin-t1-moussa-diallo-2026.pdf',
    fileSizeBytes: 215040,
    contentSha256: 'a1b2c3d4e5f6002',
    feeAmountXof: 0,
    issuedAt: '2026-11-22T15:10:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: null,
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-003',
    documentNumber: 'CONV-2026-00419',
    verificationToken: 'VRF-CONV-00419',
    templateId: 'tpl-conv',
    templateCode: 'CONVOCATION_PARENT',
    documentType: 'SUMMONS',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-001',
    studentFullName: 'Moussa Diallo-Démo',
    studentMatricule: 'DEMO-2026-101',
    enrollmentId: 'enr-demo-001',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-ts2',
    classRoomCode: 'TS2',
    classRoomName: 'Terminale S2',
    title: 'Convocation — Réunion parents-professeurs Terminale S2',
    renderedBody: 'Rencontre d’orientation post-bac prévue le samedi 5 décembre à 09h30.',
    renderedFooter: 'Censorat — Groupe Scolaire Démo',
    contentType: 'application/pdf',
    fileName: 'convocation-reunion-ts2-dec2026.pdf',
    fileSizeBytes: 96256,
    contentSha256: 'a1b2c3d4e5f6003',
    feeAmountXof: 0,
    issuedAt: '2026-11-25T11:20:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: '2026-12-06T18:00:00Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-004',
    documentNumber: 'ATT-ASS-2026-091',
    verificationToken: 'VRF-ATT-ASS-091',
    templateId: 'tpl-att-ass',
    templateCode: 'ATTESTATION_ASSIDUITE',
    documentType: 'ATTENDANCE_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-001',
    studentFullName: 'Moussa Diallo-Démo',
    studentMatricule: 'DEMO-2026-101',
    enrollmentId: 'enr-demo-001',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-ts2',
    classRoomCode: 'TS2',
    classRoomName: 'Terminale S2',
    title: "Attestation d'assiduité — Trimestre 1",
    renderedBody: 'Taux de présence constaté : 96,8 % sur la période du 1er octobre au 26 novembre.',
    renderedFooter: 'Vie scolaire — Groupe Scolaire Démo',
    contentType: 'application/pdf',
    fileName: 'attestation-assiduite-moussa-diallo-t1.pdf',
    fileSizeBytes: 112640,
    contentSha256: 'a1b2c3d4e5f6004',
    feeAmountXof: 0,
    issuedAt: '2026-11-26T08:05:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: '2027-01-31T23:59:59Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-005',
    documentNumber: 'CERT-2026-00211',
    verificationToken: 'VRF-CERT-00211',
    templateId: 'tpl-cert-scol',
    templateCode: 'CERT_SCOLARITE',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-002',
    studentFullName: 'Fatou Diallo-Démo',
    studentMatricule: 'DEMO-2026-204',
    enrollmentId: 'enr-demo-002',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-3a',
    classRoomCode: '3A',
    classRoomName: '3ème A',
    title: 'Certificat de scolarité 2026–2027',
    renderedBody: 'Atteste que Fatou Diallo-Démo est régulièrement inscrite en 3ème A.',
    renderedFooter: 'Direction du Groupe Scolaire Démo — Dakar',
    contentType: 'application/pdf',
    fileName: 'certificat-scolarite-fatou-diallo-2026.pdf',
    fileSizeBytes: 145120,
    contentSha256: 'a1b2c3d4e5f6005',
    feeAmountXof: 0,
    issuedAt: '2026-10-12T10:35:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: '2027-07-31T23:59:59Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-006',
    documentNumber: 'BUL-2026-T1-204',
    verificationToken: 'VRF-BUL-T1-204',
    templateId: 'tpl-bul-t1',
    templateCode: 'BULLETIN_T1',
    documentType: 'SUCCESS_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-002',
    studentFullName: 'Fatou Diallo-Démo',
    studentMatricule: 'DEMO-2026-204',
    enrollmentId: 'enr-demo-002',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-3a',
    classRoomCode: '3A',
    classRoomName: '3ème A',
    title: 'Bulletin officiel — Trimestre 1 (3ème A)',
    renderedBody: 'Moyenne générale : 14,15 / 20 — Rang : 5e / 32.',
    renderedFooter: 'Conseil de classe de 3ème A',
    contentType: 'application/pdf',
    fileName: 'bulletin-t1-fatou-diallo-2026.pdf',
    fileSizeBytes: 204800,
    contentSha256: 'a1b2c3d4e5f6006',
    feeAmountXof: 0,
    issuedAt: '2026-11-22T15:18:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: null,
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-007',
    documentNumber: 'ATT-INS-2026-204',
    verificationToken: 'VRF-ATT-INS-204',
    templateId: 'tpl-att-ins',
    templateCode: 'ATTESTATION_INSCRIPTION',
    documentType: 'ENROLLMENT_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-portal-002',
    studentFullName: 'Fatou Diallo-Démo',
    studentMatricule: 'DEMO-2026-204',
    enrollmentId: 'enr-demo-002',
    guardianId: 'gua-demo-001',
    guardianFullName: 'Aminata Diallo (Parent Démo)',
    academicYearId: 'ay-2026-2027',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-demo-3a',
    classRoomCode: '3A',
    classRoomName: '3ème A',
    title: "Attestation d'inscription BFEM — 2026–2027",
    renderedBody: 'Confirmation de dossier complet pour la session BFEM 2027.',
    renderedFooter: 'Secrétariat pédagogique — Groupe Scolaire Démo',
    contentType: 'application/pdf',
    fileName: 'attestation-inscription-fatou-diallo-2026.pdf',
    fileSizeBytes: 128000,
    contentSha256: 'a1b2c3d4e5f6007',
    feeAmountXof: 0,
    issuedAt: '2026-11-10T09:15:00Z',
    issuedBy: 'usr-demo-director',
    validUntil: '2027-07-31T23:59:59Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
];

function buildInitialDemoInbox(): InboxMessageDto[] {
  return [
    {
      id: 'msg-demo-001',
      campaignId: 'camp-demo-001',
      category: 'REPORT_CARD_PUBLISHED',
      relatedStudentId: 'stu-portal-001',
      subject: 'Bulletin du Trimestre 1 disponible — Moussa Diallo-Démo',
      body: 'Le bulletin officiel du 1er trimestre est désormais consultable et téléchargeable depuis votre espace documents. Moyenne générale : 15,40 / 20 (Tableau d’honneur).',
      status: 'DELIVERED',
      read: false,
      deliveredAt: '2026-11-26T08:30:00Z',
      readAt: null,
      createdAt: '2026-11-26T08:30:00Z',
    },
    {
      id: 'msg-demo-002',
      campaignId: 'camp-demo-002',
      category: 'SUMMONS',
      relatedStudentId: 'stu-portal-001',
      subject: 'Convocation — Réunion parents-professeurs Terminale S2',
      body: 'Nous vous invitons à la réunion d’orientation et de suivi de la classe de Terminale S2 le samedi 5 décembre 2026 à 09h30 en salle polyvalente.',
      status: 'DELIVERED',
      read: false,
      deliveredAt: '2026-11-25T11:25:00Z',
      readAt: null,
      createdAt: '2026-11-25T11:25:00Z',
    },
    {
      id: 'msg-demo-003',
      campaignId: 'camp-demo-003',
      category: 'PAYMENT_DUE_REMINDER',
      relatedStudentId: 'stu-portal-001',
      subject: 'Rappel échéance scolarité — 75 000 FCFA restants',
      body: 'La 2ème tranche de scolarité de Moussa Diallo-Démo (75 000 FCFA) arrive à échéance le 5 décembre 2026. Règlement possible à la caisse, par Wave ou Orange Money.',
      status: 'DELIVERED',
      read: false,
      deliveredAt: '2026-11-24T16:10:00Z',
      readAt: null,
      createdAt: '2026-11-24T16:10:00Z',
    },
    {
      id: 'msg-demo-004',
      campaignId: 'camp-demo-004',
      category: 'ABSENCE_ALERT',
      relatedStudentId: 'stu-portal-001',
      subject: 'Signalement de retard — Cours de Mathématiques (12 min)',
      body: 'Moussa Diallo-Démo s’est présenté avec 12 minutes de retard au cours de Mathématiques le 24 novembre 2026 à 08h15.',
      status: 'READ',
      read: true,
      deliveredAt: '2026-11-24T08:20:00Z',
      readAt: '2026-11-24T09:05:00Z',
      createdAt: '2026-11-24T08:20:00Z',
    },
    {
      id: 'msg-demo-005',
      campaignId: 'camp-demo-005',
      category: 'PAYMENT_RECEIPT',
      relatedStudentId: 'stu-portal-002',
      subject: 'Reçu de paiement confirmé — Scolarité Fatou Diallo-Démo',
      body: 'Votre règlement de 120 000 FCFA via Wave a bien été enregistré. Le solde de scolarité de Fatou Diallo-Démo est désormais intégralement soldé (0 FCFA).',
      status: 'READ',
      read: true,
      deliveredAt: '2026-11-15T14:40:00Z',
      readAt: '2026-11-15T15:02:00Z',
      createdAt: '2026-11-15T14:40:00Z',
    },
  ];
}

/**
 * Purely fictional development-only portal dataset when no backend is running.
 * Completely excluded from production bundles via `app.dev-providers.prod.ts`.
 */
@Injectable({ providedIn: 'root' })
export class PortalDevFallbackService implements PortalDemoFallback {
  private readonly authService = inject(AuthService);

  private preferences: ContactPreferenceDto = {
    id: 'pref-demo-me',
    contactType: 'GUARDIAN',
    contactId: 'usr-demo-parent',
    inAppEnabled: true,
    smsEnabled: true,
    whatsappEnabled: true,
    emailEnabled: false,
    marketingOptIn: false,
    preferredChannel: 'WHATSAPP',
    preferredLanguage: 'fr',
    quietHoursStart: '21:00',
    quietHoursEnd: '07:00',
    consentSource: 'USER_PORTAL',
    consentRecordedAt: '2026-10-02T10:00:00Z',
    customized: true,
  };

  isDemoSessionActive(): boolean {
    return this.authService.token() === DEV_DEMO_TOKEN;
  }

  listChildren(): Observable<readonly PortalChildProfile[]> {
    const role = this.authService.role();
    if (role === 'STUDENT') {
      return of([DEMO_CHILDREN[0]]);
    }
    return of(DEMO_CHILDREN);
  }

  getStudentOverview(studentId: string): Observable<PortalOverviewData> {
    const overview = DEMO_OVERVIEWS[studentId];
    if (!overview) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:student-not-found',
            title: 'Élève introuvable',
            status: 404,
            detail: "Impossible de charger la synthèse de l'élève demandé.",
            requestId: 'req-demo-portal-404',
          })
      );
    }
    return of(overview);
  }

  listDocuments(query: PortalDocumentsQuery): Observable<BackendPageResponse<IssuedDocumentDto>> {
    const searchLower = query.search?.trim().toLowerCase() ?? '';
    const filtered = DEMO_DOCUMENTS.filter((doc) => {
      if (query.studentId && doc.studentId !== query.studentId) {
        return false;
      }
      if (query.documentType && query.documentType !== 'ALL' && doc.documentType !== query.documentType) {
        return false;
      }
      if (!searchLower) {
        return true;
      }
      return (
        doc.title.toLowerCase().includes(searchLower) ||
        doc.documentNumber.toLowerCase().includes(searchLower) ||
        (doc.studentFullName?.toLowerCase().includes(searchLower) ?? false)
      );
    });

    const size = Math.max(1, Math.min(50, Math.trunc(query.size ?? 20)));
    const page = Math.max(0, Math.trunc(query.page ?? 0));
    const totalElements = filtered.length;
    const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / size);
    const safePage = totalPages === 0 ? 0 : Math.min(page, totalPages - 1);
    const start = safePage * size;

    return of({
      content: filtered.slice(start, start + size),
      page: safePage,
      size,
      totalElements,
      totalPages,
      first: safePage === 0,
      last: totalPages === 0 || safePage >= totalPages - 1,
    });
  }

  downloadDocument(documentId: string): Observable<DownloadedDocumentFile> {
    const doc = DEMO_DOCUMENTS.find((item) => item.id === documentId);
    if (!doc) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-not-found',
            title: 'Document introuvable',
            status: 404,
            detail: 'Le document demandé est introuvable ou a expiré.',
            requestId: 'req-demo-doc-404',
          })
      );
    }

    const summaryText = [
      `Document officiel (Démo) : ${doc.title}`,
      `Numéro : ${doc.documentNumber}`,
      `Élève : ${doc.studentFullName ?? '—'} (${doc.studentMatricule ?? '—'})`,
      `Classe : ${doc.classRoomName ?? '—'} — Année ${doc.academicYearLabel ?? '2026–2027'}`,
      `Contenu : ${doc.renderedBody ?? ''}`,
    ].join('\n');

    return of({
      blob: new Blob([summaryText], { type: 'text/plain;charset=utf-8' }),
      fileName: doc.fileName.replace(/\.pdf$/i, '.txt'),
      contentType: 'text/plain;charset=utf-8',
    });
  }

  getMyPreferences(): Observable<ContactPreferenceDto> {
    return of({ ...this.preferences });
  }

  updateMyPreferences(payload: UpdateMyPreferenceRequestDto): Observable<ContactPreferenceDto> {
    this.preferences = {
      ...this.preferences,
      inAppEnabled: payload.inAppEnabled,
      smsEnabled: payload.smsEnabled,
      whatsappEnabled: payload.whatsappEnabled,
      emailEnabled: payload.emailEnabled,
      marketingOptIn: payload.marketingOptIn,
      preferredChannel: payload.preferredChannel,
      preferredLanguage: payload.preferredLanguage,
      quietHoursStart: payload.quietHoursStart,
      quietHoursEnd: payload.quietHoursEnd,
      consentRecordedAt: new Date().toISOString(),
      customized: true,
    };
    return of({ ...this.preferences });
  }
}

/**
 * Purely fictional development-only inbox dataset when no backend is running.
 * Completely excluded from production bundles via `app.dev-providers.prod.ts`.
 */
@Injectable({ providedIn: 'root' })
export class InboxDevFallbackService implements InboxDemoFallback {
  private readonly authService = inject(AuthService);
  private messages: InboxMessageDto[] = buildInitialDemoInbox();

  isDemoSessionActive(): boolean {
    return this.authService.token() === DEV_DEMO_TOKEN;
  }

  listMessages(query: InboxListQuery): Observable<BackendPageResponse<InboxMessageDto>> {
    const filtered = this.messages.filter((msg) => {
      if (query.unreadOnly && msg.read) {
        return false;
      }
      if (query.category && query.category !== 'ALL' && msg.category !== query.category) {
        return false;
      }
      return true;
    });

    const size = Math.max(1, Math.min(50, Math.trunc(query.size ?? 20)));
    const page = Math.max(0, Math.trunc(query.page ?? 0));
    const totalElements = filtered.length;
    const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / size);
    const safePage = totalPages === 0 ? 0 : Math.min(page, totalPages - 1);
    const start = safePage * size;

    return of({
      content: filtered.slice(start, start + size),
      page: safePage,
      size,
      totalElements,
      totalPages,
      first: safePage === 0,
      last: totalPages === 0 || safePage >= totalPages - 1,
    });
  }

  getUnreadCount(): Observable<UnreadCountDto> {
    const unreadCount = this.messages.filter((m) => !m.read).length;
    return of({ unreadCount });
  }

  markAsRead(deliveryId: string): Observable<InboxMessageDto> {
    const existing = this.messages.find((m) => m.id === deliveryId);
    if (!existing) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:inbox-message-not-found',
            title: 'Notification introuvable',
            status: 404,
            detail: 'La notification demandée est introuvable.',
            requestId: 'req-demo-inbox-404',
          })
      );
    }

    const updated: InboxMessageDto = {
      ...existing,
      status: 'READ',
      read: true,
      readAt: existing.readAt ?? new Date().toISOString(),
    };
    this.messages = this.messages.map((m) => (m.id === deliveryId ? updated : m));
    return of(updated);
  }

  markAllAsRead(): Observable<MarkAllReadDto> {
    const now = new Date().toISOString();
    let markedCount = 0;
    this.messages = this.messages.map((msg) => {
      if (msg.read) {
        return msg;
      }
      markedCount += 1;
      return {
        ...msg,
        status: 'READ',
        read: true,
        readAt: now,
      };
    });
    return of({ markedCount });
  }
}
