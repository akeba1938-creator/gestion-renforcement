import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  DOCUMENT_TYPE_LABELS,
  DocumentDownloadResult,
  DocumentTemplateDto,
  DocumentVerificationResult,
  DocumentsKpiSummary,
  DocumentsListQuery,
  DocumentsPageResult,
  IssueDocumentInput,
  OfficialDocumentRecord,
  ReissueDocumentInput,
  RevokeDocumentInput,
  buildStudentInitials,
  computeFallbackKpisFromDocuments,
  matchesDocumentTypeFilter,
} from '../models/documents.model';
import { DocumentsDemoFallback } from './documents-demo-fallback.token';

const DEV_DEMO_TOKEN = 'demo-memory-token';

interface DemoStudentRef {
  readonly id: string;
  readonly fullName: string;
  readonly matricule: string;
  readonly className: string;
  readonly guardianName: string;
}

const DEMO_STUDENTS: readonly DemoStudentRef[] = [
  {
    id: 'stu-demo-001',
    fullName: 'Aminata Diallo-Démo',
    matricule: 'DEMO-2026-001',
    className: 'Terminale S2',
    guardianName: 'Mamadou Diallo-Démo',
  },
  {
    id: 'stu-demo-002',
    fullName: 'Cheikh Tidiane Ndiaye-Démo',
    matricule: 'DEMO-2026-002',
    className: '3ème A',
    guardianName: 'Awa Ndiaye-Démo',
  },
  {
    id: 'stu-demo-003',
    fullName: 'Fatou Bintou Sow-Démo',
    matricule: 'DEMO-2026-003',
    className: '6ème B',
    guardianName: 'Ibrahima Sow-Démo',
  },
  {
    id: 'stu-demo-004',
    fullName: 'Mouhamadou Fall-Démo',
    matricule: 'DEMO-2026-004',
    className: '1ère L',
    guardianName: 'Mariama Fall-Démo',
  },
  {
    id: 'stu-demo-005',
    fullName: 'Aïssatou Ba-Démo',
    matricule: 'DEMO-2026-005',
    className: 'CM2 (Primaire)',
    guardianName: 'Ousmane Ba-Démo',
  },
  {
    id: 'stu-demo-006',
    fullName: 'Moussa Diop-Démo',
    matricule: 'DEMO-2026-006',
    className: 'Seconde S',
    guardianName: 'Sokhna Diop-Démo',
  },
  {
    id: 'stu-demo-007',
    fullName: 'Khady Sall-Démo',
    matricule: 'DEMO-2026-007',
    className: 'Terminale S2',
    guardianName: 'Abdoulaye Sall-Démo',
  },
  {
    id: 'stu-demo-008',
    fullName: 'Oumar Gueye-Démo',
    matricule: 'DEMO-2026-008',
    className: '3ème A',
    guardianName: 'Ndèye Gueye-Démo',
  },
];

const INITIAL_DEMO_TEMPLATES: readonly DocumentTemplateDto[] = [
  {
    id: 'tpl-demo-001',
    code: 'CERT-SCOL-FR',
    name: 'Certificat de scolarité standard',
    description: 'Certificat officiel attestant la scolarité pour l’année en cours.',
    documentType: 'SCHOOLING_CERTIFICATE',
    language: 'fr',
    titleTemplate: 'Certificat de scolarité — {{academicYearLabel}}',
    bodyTemplate:
      "Le Directeur de {{schoolName}} certifie que l'élève {{studentFullName}} (matricule {{studentMatricule}}) est régulièrement inscrit(e) en classe de {{classRoomName}}.",
    footerTemplate: 'Fait à Dakar, le {{issueDate}}. Le Directeur.',
    defaultValidityDays: 180,
    feeAmountXof: 1000,
    active: true,
    declaredVariables: ['schoolName', 'studentFullName', 'studentMatricule', 'classRoomName'],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'tpl-demo-002',
    code: 'CONVOC-PARENTS-FR',
    name: 'Convocation des parents / tuteurs',
    description: 'Convocation officielle avec motif et horaire Africa/Dakar.',
    documentType: 'SUMMONS',
    language: 'fr',
    titleTemplate: 'Convocation de la Direction',
    bodyTemplate:
      'Monsieur/Madame {{guardianFullName}}, vous êtes convié(e) à la Direction concernant l’élève {{studentFullName}} ({{classRoomName}}).',
    footerTemplate: 'Merci de présenter cette convocation à l’accueil.',
    defaultValidityDays: 30,
    feeAmountXof: 0,
    active: true,
    declaredVariables: ['guardianFullName', 'studentFullName', 'classRoomName'],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'tpl-demo-003',
    code: 'ATT-INSC-FR',
    name: "Attestation d'inscription",
    description: "Attestation officielle confirmant l'inscription administrative.",
    documentType: 'ENROLLMENT_ATTESTATION',
    language: 'fr',
    titleTemplate: "Attestation d'inscription",
    bodyTemplate:
      "Nous attestons que {{studentFullName}} ({{studentMatricule}}) a finalisé son inscription en {{classRoomName}} pour l'année {{academicYearLabel}}.",
    footerTemplate: 'Document officiel vérifiable par code sécurisé.',
    defaultValidityDays: 180,
    feeAmountXof: 500,
    active: true,
    declaredVariables: ['studentFullName', 'studentMatricule', 'classRoomName'],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'tpl-demo-004',
    code: 'ATT-ASSID-FR',
    name: "Attestation d'assiduité",
    description: 'Attestation de présence régulière aux cours.',
    documentType: 'ATTENDANCE_ATTESTATION',
    language: 'fr',
    titleTemplate: "Attestation d'assiduité",
    bodyTemplate:
      "La Direction atteste de l'assiduité régulière de {{studentFullName}} ({{studentMatricule}}) en classe de {{classRoomName}}.",
    footerTemplate: 'Cachet et signature de la Direction.',
    defaultValidityDays: 90,
    feeAmountXof: 500,
    active: true,
    declaredVariables: ['studentFullName', 'studentMatricule', 'classRoomName'],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
];

const INITIAL_DEMO_DOCUMENTS: readonly OfficialDocumentRecord[] = [
  {
    id: 'doc-demo-001',
    documentNumber: 'DOC-2026-0048',
    verificationToken: 'verif-doc-2026-0048-demo',
    templateId: 'tpl-demo-001',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-001',
    studentName: 'Aminata Diallo-Démo',
    studentInitials: 'AD',
    studentMatricule: 'DEMO-2026-001',
    guardianName: 'Mamadou Diallo-Démo',
    academicYearLabel: '2026–2027',
    className: 'Terminale S2',
    title: 'Certificat de scolarité — 2026–2027',
    renderedBody:
      "Le Directeur du Groupe Scolaire Démo certifie que l'élève Aminata Diallo-Démo (matricule DEMO-2026-001) est régulièrement inscrite en classe de Terminale S2 pour l'année scolaire 2026–2027.",
    renderedFooter: 'Fait à Dakar, le 26/11/2026. La Direction.',
    fileName: 'DOC-2026-0048.pdf',
    fileSizeBytes: 42180,
    contentSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    feeAmountXof: 1000,
    issuedAtUtc: '2026-11-26T10:15:00Z',
    validUntilUtc: '2027-05-25T10:15:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-002',
    documentNumber: 'DOC-2026-0047',
    verificationToken: 'verif-doc-2026-0047-demo',
    templateId: 'tpl-demo-002',
    templateCode: 'CONVOC-PARENTS-FR',
    documentType: 'SUMMONS',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-002',
    studentName: 'Cheikh Tidiane Ndiaye-Démo',
    studentInitials: 'CN',
    studentMatricule: 'DEMO-2026-002',
    guardianName: 'Awa Ndiaye-Démo',
    academicYearLabel: '2026–2027',
    className: '3ème A',
    title: 'Convocation — Entretien pédagogique',
    renderedBody:
      'Madame Awa Ndiaye-Démo est conviée au bureau du Censeur le 30/11/2026 à 10:30 (heure de Dakar) au sujet de Cheikh Tidiane Ndiaye-Démo (3ème A). Motif : Suivi des absences répétées et accompagnement trimestriel.',
    renderedFooter: 'Merci de confirmer votre présence au secrétariat.',
    fileName: 'DOC-2026-0047.pdf',
    fileSizeBytes: 38920,
    contentSha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    feeAmountXof: 0,
    issuedAtUtc: '2026-11-25T15:40:00Z',
    validUntilUtc: '2026-12-25T15:40:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-003',
    documentNumber: 'DOC-2026-0046',
    verificationToken: 'verif-doc-2026-0046-demo',
    templateId: 'tpl-demo-003',
    templateCode: 'ATT-INSC-FR',
    documentType: 'ENROLLMENT_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-003',
    studentName: 'Fatou Bintou Sow-Démo',
    studentInitials: 'FS',
    studentMatricule: 'DEMO-2026-003',
    guardianName: 'Ibrahima Sow-Démo',
    academicYearLabel: '2026–2027',
    className: '6ème B',
    title: "Attestation d'inscription",
    renderedBody:
      "Nous attestons que Fatou Bintou Sow-Démo (DEMO-2026-003) est régulièrement inscrite en 6ème B pour l'année 2026–2027.",
    renderedFooter: 'Délivré pour servir et valoir ce que de droit.',
    fileName: 'DOC-2026-0046.pdf',
    fileSizeBytes: 36410,
    contentSha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    feeAmountXof: 500,
    issuedAtUtc: '2026-11-24T11:20:00Z',
    validUntilUtc: '2027-05-23T11:20:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-004',
    documentNumber: 'DOC-2026-0045',
    verificationToken: 'verif-doc-2026-0045-demo',
    templateId: 'tpl-demo-001',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: 'doc-demo-000',
    editionNumber: 2,
    duplicate: true,
    reissueReason: 'Perte de l’exemplaire original lors du dépôt de dossier bourse',
    studentId: 'stu-demo-004',
    studentName: 'Mouhamadou Fall-Démo',
    studentInitials: 'MF',
    studentMatricule: 'DEMO-2026-004',
    guardianName: 'Mariama Fall-Démo',
    academicYearLabel: '2026–2027',
    className: '1ère L',
    title: 'Certificat de scolarité (Duplicata #2)',
    renderedBody:
      "Duplicata officiel certifiant que Mouhamadou Fall-Démo (DEMO-2026-004) est inscrit en 1ère L pour l'année scolaire 2026–2027.",
    renderedFooter: 'Duplicata n° 2 — Fait à Dakar.',
    fileName: 'DOC-2026-0045.pdf',
    fileSizeBytes: 43120,
    contentSha256: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
    feeAmountXof: 1000,
    issuedAtUtc: '2026-11-22T09:05:00Z',
    validUntilUtc: '2027-05-21T09:05:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-005',
    documentNumber: 'DOC-2026-0044',
    verificationToken: 'verif-doc-2026-0044-demo',
    templateId: 'tpl-demo-002',
    templateCode: 'CONVOC-PARENTS-FR',
    documentType: 'SUMMONS',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-005',
    studentName: 'Aïssatou Ba-Démo',
    studentInitials: 'AB',
    studentMatricule: 'DEMO-2026-005',
    guardianName: 'Ousmane Ba-Démo',
    academicYearLabel: '2026–2027',
    className: 'CM2 (Primaire)',
    title: 'Convocation — Bilan mi-trimestre',
    renderedBody:
      'Monsieur Ousmane Ba-Démo est convié le 02/12/2026 à 09:00 (heure de Dakar) pour le bilan de mi-trimestre de Aïssatou Ba-Démo (CM2).',
    renderedFooter: 'La Direction du cycle primaire.',
    fileName: 'DOC-2026-0044.pdf',
    fileSizeBytes: 37500,
    contentSha256: '2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',
    feeAmountXof: 0,
    issuedAtUtc: '2026-11-20T14:10:00Z',
    validUntilUtc: '2026-12-20T14:10:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-006',
    documentNumber: 'DOC-2026-0043',
    verificationToken: 'verif-doc-2026-0043-demo',
    templateId: 'tpl-demo-001',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'REVOKED',
    validityStatus: 'REVOKED',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-006',
    studentName: 'Moussa Diop-Démo',
    studentInitials: 'MD',
    studentMatricule: 'DEMO-2026-006',
    guardianName: 'Sokhna Diop-Démo',
    academicYearLabel: '2026–2027',
    className: 'Seconde S',
    title: 'Certificat de scolarité — 2026–2027',
    renderedBody:
      "Certificat initial émis avec erreur d'orthographe sur la classe d'affectation.",
    renderedFooter: 'Fait à Dakar.',
    fileName: 'DOC-2026-0043.pdf',
    fileSizeBytes: 41000,
    contentSha256: '19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7',
    feeAmountXof: 1000,
    issuedAtUtc: '2026-11-18T11:00:00Z',
    validUntilUtc: '2027-05-17T11:00:00Z',
    revokedAtUtc: '2026-11-18T16:25:00Z',
    revocationReason: 'Erreur de classe corrigée — nouveau certificat réédité',
  },
  {
    id: 'doc-demo-007',
    documentNumber: 'DOC-2026-0042',
    verificationToken: 'verif-doc-2026-0042-demo',
    templateId: 'tpl-demo-004',
    templateCode: 'ATT-ASSID-FR',
    documentType: 'ATTENDANCE_ATTESTATION',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-007',
    studentName: 'Khady Sall-Démo',
    studentInitials: 'KS',
    studentMatricule: 'DEMO-2026-007',
    guardianName: 'Abdoulaye Sall-Démo',
    academicYearLabel: '2026–2027',
    className: 'Terminale S2',
    title: "Attestation d'assiduité — 1er trimestre",
    renderedBody:
      "La Direction atteste de l'assiduité exemplaire de Khady Sall-Démo (DEMO-2026-007) en Terminale S2.",
    renderedFooter: 'Fait à Dakar, le 15/11/2026.',
    fileName: 'DOC-2026-0042.pdf',
    fileSizeBytes: 35800,
    contentSha256: '4a44dc15364204a80fe80e9039455cc1608281820fe2b24f1e5233ade6af1dd5',
    feeAmountXof: 500,
    issuedAtUtc: '2026-11-15T09:30:00Z',
    validUntilUtc: '2027-02-13T09:30:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-008',
    documentNumber: 'DOC-2026-0041',
    verificationToken: 'verif-doc-2026-0041-demo',
    templateId: null,
    templateCode: null,
    documentType: 'CUSTOM_ADMINISTRATIVE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-008',
    studentName: 'Oumar Gueye-Démo',
    studentInitials: 'OG',
    studentMatricule: 'DEMO-2026-008',
    guardianName: 'Ndèye Gueye-Démo',
    academicYearLabel: '2026–2027',
    className: '3ème A',
    title: 'Autorisation de sortie scolaire',
    renderedBody:
      "Document administratif officiel autorisant la participation de Oumar Gueye-Démo (3ème A) à la visite pédagogique au Musée des Civilisations Noires.",
    renderedFooter: 'Direction des études — Dakar.',
    fileName: 'DOC-2026-0041.pdf',
    fileSizeBytes: 33150,
    contentSha256: '4fc82b26aecb47d2868c4efbe3581732a3e7cbcc6c2efb32062c08170a05eeb8',
    feeAmountXof: 0,
    issuedAtUtc: '2026-11-12T13:45:00Z',
    validUntilUtc: '2026-12-12T13:45:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
  {
    id: 'doc-demo-009',
    documentNumber: 'DOC-2026-0040',
    verificationToken: 'verif-doc-2026-0040-demo',
    templateId: 'tpl-demo-001',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-demo-006',
    studentName: 'Moussa Diop-Démo',
    studentInitials: 'MD',
    studentMatricule: 'DEMO-2026-006',
    guardianName: 'Sokhna Diop-Démo',
    academicYearLabel: '2026–2027',
    className: 'Seconde S',
    title: 'Certificat de scolarité — 2026–2027',
    renderedBody:
      "Le Directeur certifie que Moussa Diop-Démo (DEMO-2026-006) est régulièrement inscrit en Seconde S.",
    renderedFooter: 'Fait à Dakar, le 19/11/2026.',
    fileName: 'DOC-2026-0040.pdf',
    fileSizeBytes: 41890,
    contentSha256: '6b51d431df5d7f141cbececcf79edf3dd861c3b4069f0b11661a3eefacbba918',
    feeAmountXof: 1000,
    issuedAtUtc: '2026-11-19T08:50:00Z',
    validUntilUtc: '2027-05-18T08:50:00Z',
    revokedAtUtc: null,
    revocationReason: null,
  },
];

function buildMinimalDemoPdfBlob(doc: OfficialDocumentRecord): Blob {
  const safeLine = `${doc.documentNumber} - ${doc.studentName}`.replace(/[()\\]/g, '');
  const content = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R >> endobj',
    `4 0 obj << /Length ${safeLine.length + 34} >> stream`,
    `BT /F1 12 Tf 72 760 Td (${safeLine}) Tj ET`,
    'endstream endobj',
    'xref',
    '0 5',
    '0000000000 65535 f ',
    'trailer << /Root 1 0 R /Size 5 >>',
    'startxref',
    '0',
    '%%EOF',
  ].join('\n');
  return new Blob([content], { type: 'application/pdf' });
}

/**
 * Purely fictional school documents dataset for local development mode only (`/dev-login` without backend).
 * Never bundled in production builds (excluded via `app.dev-providers.prod.ts` file replacement).
 */
@Injectable({ providedIn: 'root' })
export class DocumentsDevFallbackService implements DocumentsDemoFallback {
  private readonly authService = inject(AuthService);

  private documents: OfficialDocumentRecord[] = [...INITIAL_DEMO_DOCUMENTS];
  private readonly templates: readonly DocumentTemplateDto[] = [...INITIAL_DEMO_TEMPLATES];
  private sequence = 48;

  isDemoSessionActive(): boolean {
    return this.authService.token() === DEV_DEMO_TOKEN;
  }

  listTemplates(): Observable<readonly DocumentTemplateDto[]> {
    return of(this.templates);
  }

  listDocuments(query: DocumentsListQuery): Observable<DocumentsPageResult> {
    const search = query.search?.trim().toLowerCase() ?? '';
    const typeFilter = query.typeFilter ?? 'ALL';
    const statusFilter = query.statusFilter ?? 'ALL';

    const filtered = this.documents.filter((doc) => {
      if (!matchesDocumentTypeFilter(doc.documentType, typeFilter)) {
        return false;
      }
      if (statusFilter === 'VALID' && doc.validityStatus !== 'VALID') {
        return false;
      }
      if (statusFilter === 'REVOKED' && doc.status !== 'REVOKED') {
        return false;
      }
      if (statusFilter === 'DUPLICATE' && !doc.duplicate) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        doc.documentNumber.toLowerCase().includes(search) ||
        doc.studentName.toLowerCase().includes(search) ||
        doc.studentMatricule.toLowerCase().includes(search) ||
        doc.title.toLowerCase().includes(search) ||
        doc.className.toLowerCase().includes(search)
      );
    });

    const sorted = [...filtered].sort((a, b) => b.issuedAtUtc.localeCompare(a.issuedAtUtc));
    const size = Math.max(1, Math.min(100, Math.trunc(query.size || 8)));
    const totalElements = sorted.length;
    const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / size);
    const requestedPage = Math.max(0, Math.trunc(query.page || 0));
    const safePage = totalPages === 0 ? 0 : Math.min(requestedPage, totalPages - 1);
    const start = safePage * size;
    const content = sorted.slice(start, start + size);

    const kpis = computeFallbackKpisFromDocuments(
      this.documents,
      this.templates.filter((t) => t.active).length
    );

    return of({
      content,
      page: safePage,
      size,
      totalElements,
      totalPages,
      first: safePage === 0,
      last: totalPages === 0 || safePage >= totalPages - 1,
      kpis,
      templates: this.templates,
    });
  }

  getSummary(): Observable<DocumentsKpiSummary> {
    return of(
      computeFallbackKpisFromDocuments(
        this.documents,
        this.templates.filter((t) => t.active).length
      )
    );
  }

  issueDocument(input: IssueDocumentInput): Observable<OfficialDocumentRecord> {
    const student =
      DEMO_STUDENTS.find((s) => s.id === input.studentId) ?? {
        id: input.studentId,
        fullName: 'Élève Sélectionné-Démo',
        matricule: 'DEMO-2026-099',
        className: 'Terminale S2',
        guardianName: 'Tuteur-Démo',
      };

    this.sequence += 1;
    const seqStr = String(this.sequence).padStart(4, '0');
    const documentNumber = `DOC-2026-${seqStr}`;
    const nowIso = new Date().toISOString();
    const validUntilIso = new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString();
    const matchedTemplate = input.templateId
      ? this.templates.find((t) => t.id === input.templateId) ?? null
      : null;

    const typeLabel = DOCUMENT_TYPE_LABELS[input.documentType];
    const title = input.title?.trim() || `${typeLabel} — 2026–2027`;
    const noteLine = input.note?.trim() ? ` Note : ${input.note.trim()}.` : '';
    const renderedBody =
      input.documentType === 'SUMMONS'
        ? `Convocation de ${student.guardianName} concernant ${student.fullName} (${student.className}) le ${
            input.summonsDateTimeDakar?.replace('T', ' à ') || 'date à confirmer'
          } (heure de Dakar). Motif : ${input.summonsReason?.trim() || 'Entretien direction'}.${noteLine}`
        : `La Direction certifie que ${student.fullName} (${student.matricule}) est régulièrement inscrit(e) en ${student.className} pour l'année scolaire 2026–2027.${noteLine}`;

    const created: OfficialDocumentRecord = {
      id: `doc-demo-${seqStr}`,
      documentNumber,
      verificationToken: `verif-doc-2026-${seqStr}-demo`,
      templateId: matchedTemplate?.id ?? null,
      templateCode: matchedTemplate?.code ?? null,
      documentType: input.documentType,
      status: 'ISSUED',
      validityStatus: 'VALID',
      originalDocumentId: null,
      editionNumber: 1,
      duplicate: false,
      reissueReason: null,
      studentId: student.id,
      studentName: student.fullName,
      studentInitials: buildStudentInitials(student.fullName),
      studentMatricule: student.matricule,
      guardianName: student.guardianName,
      academicYearLabel: '2026–2027',
      className: student.className,
      title,
      renderedBody,
      renderedFooter: 'Fait à Dakar. Document officiel vérifiable.',
      fileName: `${documentNumber}.pdf`,
      fileSizeBytes: 39420,
      contentSha256: `demo5a256${seqStr}9afbf4c8996fb92427ae41e4649b934ca495991b7852b855`,
      feeAmountXof: matchedTemplate?.feeAmountXof ?? 0,
      issuedAtUtc: nowIso,
      validUntilUtc: validUntilIso,
      revokedAtUtc: null,
      revocationReason: null,
    };

    this.documents = [created, ...this.documents];
    return of(created);
  }

  downloadDocument(
    documentId: string,
    fallbackFileName?: string
  ): Observable<DocumentDownloadResult> {
    const found = this.documents.find((d) => d.id === documentId);
    if (!found) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-not-found',
            title: 'Document introuvable',
            status: 404,
            detail: "Le fichier PDF demandé n'existe pas ou n'est plus accessible.",
            requestId: 'req-demo-doc-dl-404',
          })
      );
    }

    return of({
      blob: buildMinimalDemoPdfBlob(found),
      fileName: found.fileName || fallbackFileName || `${found.documentNumber}.pdf`,
      documentNumber: found.documentNumber,
      contentSha256: found.contentSha256,
    });
  }

  reissueDocument(
    documentId: string,
    input: ReissueDocumentInput
  ): Observable<OfficialDocumentRecord> {
    const original = this.documents.find((d) => d.id === documentId);
    if (!original) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-not-found',
            title: 'Document introuvable',
            status: 404,
            detail: "Impossible de rééditer un document inexistant.",
            requestId: 'req-demo-doc-reissue-404',
          })
      );
    }

    this.sequence += 1;
    const seqStr = String(this.sequence).padStart(4, '0');
    const documentNumber = `DOC-2026-${seqStr}`;
    const nextEdition = original.editionNumber + 1;
    const nowIso = new Date().toISOString();

    const duplicate: OfficialDocumentRecord = {
      ...original,
      id: `doc-demo-${seqStr}`,
      documentNumber,
      verificationToken: `verif-doc-2026-${seqStr}-demo`,
      status: 'ISSUED',
      validityStatus: 'VALID',
      originalDocumentId: original.originalDocumentId ?? original.id,
      editionNumber: nextEdition,
      duplicate: true,
      reissueReason: input.reason.trim(),
      title: `${original.title.replace(/\s*\(Duplicata #\d+\)$/, '')} (Duplicata #${nextEdition})`,
      fileName: `${documentNumber}.pdf`,
      issuedAtUtc: nowIso,
      revokedAtUtc: null,
      revocationReason: null,
    };

    this.documents = [duplicate, ...this.documents];
    return of(duplicate);
  }

  revokeDocument(
    documentId: string,
    input: RevokeDocumentInput
  ): Observable<OfficialDocumentRecord> {
    const existing = this.documents.find((d) => d.id === documentId);
    if (!existing) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-not-found',
            title: 'Document introuvable',
            status: 404,
            detail: "Le document sélectionné est introuvable.",
            requestId: 'req-demo-doc-revoke-404',
          })
      );
    }

    if (existing.status === 'REVOKED') {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-already-revoked',
            title: 'Document déjà révoqué',
            status: 409,
            detail: 'Ce document officiel a déjà été révoqué.',
            requestId: 'req-demo-doc-revoke-409',
          })
      );
    }

    const updated: OfficialDocumentRecord = {
      ...existing,
      status: 'REVOKED',
      validityStatus: 'REVOKED',
      revokedAtUtc: new Date().toISOString(),
      revocationReason: input.reason.trim(),
    };

    this.documents = this.documents.map((doc) => (doc.id === documentId ? updated : doc));
    return of(updated);
  }

  verifyDocument(verificationToken: string): Observable<DocumentVerificationResult> {
    const trimmed = verificationToken.trim();
    const found = this.documents.find(
      (doc) =>
        doc.verificationToken.toLowerCase() === trimmed.toLowerCase() ||
        doc.documentNumber.toLowerCase() === trimmed.toLowerCase()
    );

    if (!found) {
      return throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:document-not-found',
            title: 'Document introuvable',
            status: 404,
            detail:
              "Aucun document officiel ne correspond à ce jeton de vérification. Vérifiez le code saisi.",
            requestId: 'req-demo-doc-verify-404',
          })
      );
    }

    const originalDoc = found.originalDocumentId
      ? this.documents.find((d) => d.id === found.originalDocumentId) ?? null
      : null;

    return of({
      documentId: found.id,
      documentNumber: found.documentNumber,
      documentType: found.documentType,
      status: found.status,
      validityStatus: found.validityStatus,
      authentic: found.status !== 'REVOKED' && found.validityStatus === 'VALID',
      integrityVerified: true,
      duplicate: found.duplicate,
      editionNumber: found.editionNumber,
      originalDocumentNumber: originalDoc?.documentNumber ?? null,
      reissueReason: found.reissueReason,
      schoolCode: 'LYC-DKR',
      schoolName: this.authService.user()?.tenantName ?? 'Groupe Scolaire Démo',
      studentFullName: found.studentName,
      studentMatricule: found.studentMatricule,
      academicYearCode: found.academicYearLabel,
      title: found.title,
      contentSha256: found.contentSha256,
      issuedAtUtc: found.issuedAtUtc,
      validUntilUtc: found.validUntilUtc,
      revokedAtUtc: found.revokedAtUtc,
      revocationReason: found.revocationReason,
    });
  }
}
