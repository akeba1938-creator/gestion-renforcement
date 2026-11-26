/**
 * Strict TypeScript models aligned with backend `schooldocs` module:
 * - `DocumentType.java`
 * - `DocumentStatus.java`
 * - `DocumentValidityStatus.java`
 * - `IssuedDocumentController.java` (`/api/v1/schooldocs/...`)
 * - `DocumentTemplateController.java` (`/api/v1/schooldocs/templates`)
 */

export type BackendDocumentType =
  | 'SCHOOLING_CERTIFICATE'
  | 'ENROLLMENT_ATTESTATION'
  | 'ATTENDANCE_ATTESTATION'
  | 'SUCCESS_ATTESTATION'
  | 'SUMMONS'
  | 'CUSTOM_ADMINISTRATIVE';

export type BackendDocumentStatus = 'ISSUED' | 'REVOKED';

export type BackendDocumentValidityStatus = 'VALID' | 'EXPIRED' | 'REVOKED';

export type DocumentTypeFilter =
  | 'ALL'
  | 'SCHOOLING_CERTIFICATE'
  | 'ATTESTATION'
  | 'SUMMONS'
  | 'CUSTOM_ADMINISTRATIVE';

export type DocumentStatusFilter = 'ALL' | 'VALID' | 'REVOKED' | 'DUPLICATE';

export interface BackendPageResponse<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

export interface DocumentTemplateDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly documentType: BackendDocumentType;
  readonly language: string;
  readonly titleTemplate: string;
  readonly bodyTemplate: string;
  readonly footerTemplate: string | null;
  readonly defaultValidityDays: number | null;
  readonly feeAmountXof: number;
  readonly active: boolean;
  readonly declaredVariables: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface IssuedDocumentDto {
  readonly id: string;
  readonly documentNumber: string;
  readonly verificationToken: string;
  readonly templateId: string | null;
  readonly templateCode: string | null;
  readonly documentType: BackendDocumentType;
  readonly status: BackendDocumentStatus;
  readonly validityStatus: BackendDocumentValidityStatus;
  readonly originalDocumentId: string | null;
  readonly editionNumber: number;
  readonly duplicate: boolean;
  readonly reissueReason: string | null;
  readonly studentId: string;
  readonly studentFullName: string | null;
  readonly studentMatricule: string | null;
  readonly enrollmentId: string | null;
  readonly guardianId: string | null;
  readonly guardianFullName: string | null;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly academicYearLabel: string | null;
  readonly classRoomId: string | null;
  readonly classRoomCode: string | null;
  readonly classRoomName: string | null;
  readonly title: string;
  readonly renderedBody: string;
  readonly renderedFooter: string | null;
  readonly contentType: string;
  readonly fileName: string;
  readonly fileSizeBytes: number;
  readonly contentSha256: string;
  readonly feeAmountXof: number;
  readonly issuedAt: string;
  readonly issuedBy: string;
  readonly validUntil: string | null;
  readonly revokedAt: string | null;
  readonly revokedBy: string | null;
  readonly revocationReason: string | null;
}

export interface IssueDocumentRequestDto {
  readonly templateId?: string | null;
  readonly documentType?: BackendDocumentType | null;
  readonly studentId: string;
  readonly guardianId?: string | null;
  readonly academicYearId?: string | null;
  readonly classRoomId?: string | null;
  readonly title?: string | null;
  readonly body?: string | null;
  readonly footer?: string | null;
  readonly variables?: Readonly<Record<string, string>>;
  readonly validityDays?: number | null;
  readonly feeAmountXof?: number | null;
  readonly idempotencyKey?: string;
}

export interface ReissueDocumentRequestDto {
  readonly reason: string;
  readonly validityDays?: number | null;
  readonly feeAmountXof?: number | null;
  readonly idempotencyKey?: string;
}

export interface RevokeDocumentRequestDto {
  readonly reason: string;
}

export interface DocumentVerificationDto {
  readonly documentId: string;
  readonly documentNumber: string;
  readonly documentType: BackendDocumentType;
  readonly status: BackendDocumentStatus;
  readonly validityStatus: BackendDocumentValidityStatus;
  readonly authentic: boolean;
  readonly integrityVerified: boolean;
  readonly duplicate: boolean;
  readonly editionNumber: number;
  readonly originalDocumentId: string | null;
  readonly originalDocumentNumber: string | null;
  readonly reissueReason: string | null;
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly studentFullName: string | null;
  readonly studentMatricule: string | null;
  readonly academicYearCode: string | null;
  readonly title: string;
  readonly contentSha256: string;
  readonly issuedAt: string;
  readonly validUntil: string | null;
  readonly revokedAt: string | null;
  readonly revocationReason: string | null;
}

export interface SchoolDocsSummaryDto {
  readonly activeTemplates: number;
  readonly inactiveTemplates: number;
  readonly totalDocuments: number;
  readonly validDocuments: number;
  readonly expiredDocuments: number;
  readonly revokedDocuments: number;
  readonly duplicateDocuments: number;
  readonly totalStorageBytes: number;
  readonly totalStorageMiB: number;
  readonly totalFeeAmountXof: number;
  readonly documentsByType: Readonly<Partial<Record<BackendDocumentType, number>>>;
}

export interface OfficialDocumentRecord {
  readonly id: string;
  readonly documentNumber: string;
  readonly verificationToken: string;
  readonly templateId: string | null;
  readonly templateCode: string | null;
  readonly documentType: BackendDocumentType;
  readonly status: BackendDocumentStatus;
  readonly validityStatus: BackendDocumentValidityStatus;
  readonly originalDocumentId: string | null;
  readonly editionNumber: number;
  readonly duplicate: boolean;
  readonly reissueReason: string | null;
  readonly studentId: string;
  readonly studentName: string;
  readonly studentInitials: string;
  readonly studentMatricule: string;
  readonly guardianName: string | null;
  readonly academicYearLabel: string;
  readonly className: string;
  readonly title: string;
  readonly renderedBody: string;
  readonly renderedFooter: string | null;
  readonly fileName: string;
  readonly fileSizeBytes: number;
  readonly contentSha256: string;
  readonly feeAmountXof: number;
  readonly issuedAtUtc: string;
  readonly validUntilUtc: string | null;
  readonly revokedAtUtc: string | null;
  readonly revocationReason: string | null;
}

export interface DocumentsKpiSummary {
  readonly totalDocuments: number;
  readonly schoolingCertificates: number;
  readonly summonsCount: number;
  readonly revokedDocuments: number;
  readonly validDocuments: number;
  readonly duplicateDocuments: number;
  readonly activeTemplates: number;
}

export interface DocumentStudentOption {
  readonly id: string;
  readonly fullName: string;
  readonly matricule: string;
  readonly className: string;
  readonly guardianName: string | null;
}

export interface DocumentsListQuery {
  readonly search?: string;
  readonly typeFilter?: DocumentTypeFilter;
  readonly statusFilter?: DocumentStatusFilter;
  readonly page: number;
  readonly size: number;
  readonly sortBy?: string;
  readonly direction?: 'ASC' | 'DESC';
}

export interface DocumentsPageResult {
  readonly content: readonly OfficialDocumentRecord[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
  readonly kpis: DocumentsKpiSummary;
  readonly templates: readonly DocumentTemplateDto[];
}

export interface IssueDocumentInput {
  readonly studentId: string;
  readonly documentType: BackendDocumentType;
  readonly templateId?: string | null;
  readonly title?: string;
  readonly summonsReason?: string;
  readonly summonsDateTimeDakar?: string;
  readonly note?: string;
  readonly idempotencyKey?: string;
}

export interface ReissueDocumentInput {
  readonly reason: string;
  readonly idempotencyKey?: string;
}

export interface RevokeDocumentInput {
  readonly reason: string;
}

export interface DocumentDownloadResult {
  readonly blob: Blob;
  readonly fileName: string;
  readonly documentNumber: string | null;
  readonly contentSha256: string | null;
}

export interface DocumentVerificationResult {
  readonly documentId: string;
  readonly documentNumber: string;
  readonly documentType: BackendDocumentType;
  readonly status: BackendDocumentStatus;
  readonly validityStatus: BackendDocumentValidityStatus;
  readonly authentic: boolean;
  readonly integrityVerified: boolean;
  readonly duplicate: boolean;
  readonly editionNumber: number;
  readonly originalDocumentNumber: string | null;
  readonly reissueReason: string | null;
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly studentFullName: string;
  readonly studentMatricule: string;
  readonly academicYearCode: string;
  readonly title: string;
  readonly contentSha256: string;
  readonly issuedAtUtc: string;
  readonly validUntilUtc: string | null;
  readonly revokedAtUtc: string | null;
  readonly revocationReason: string | null;
}

export const DOCUMENT_TYPE_LABELS: Readonly<Record<BackendDocumentType, string>> = {
  SCHOOLING_CERTIFICATE: 'Certificat de scolarité',
  ENROLLMENT_ATTESTATION: "Attestation d'inscription",
  ATTENDANCE_ATTESTATION: "Attestation d'assiduité",
  SUCCESS_ATTESTATION: 'Attestation de réussite',
  SUMMONS: 'Convocation',
  CUSTOM_ADMINISTRATIVE: 'Document administratif',
};

export const ATTESTATION_TYPES: readonly BackendDocumentType[] = [
  'ENROLLMENT_ATTESTATION',
  'ATTENDANCE_ATTESTATION',
  'SUCCESS_ATTESTATION',
];

export function isAttestationType(type: BackendDocumentType): boolean {
  return (
    type === 'ENROLLMENT_ATTESTATION' ||
    type === 'ATTENDANCE_ATTESTATION' ||
    type === 'SUCCESS_ATTESTATION'
  );
}

export function matchesDocumentTypeFilter(
  type: BackendDocumentType,
  filter: DocumentTypeFilter
): boolean {
  if (filter === 'ALL') {
    return true;
  }
  if (filter === 'ATTESTATION') {
    return isAttestationType(type);
  }
  return type === filter;
}

export function buildStudentInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'EL';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function generateDocumentIdempotencyKey(prefix = 'doc'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function mapIssuedDocumentDtoToRecord(dto: IssuedDocumentDto): OfficialDocumentRecord {
  const studentName = dto.studentFullName?.trim() || 'Élève inscrit';
  const studentMatricule = dto.studentMatricule?.trim() || '—';
  return {
    id: dto.id,
    documentNumber: dto.documentNumber,
    verificationToken: dto.verificationToken,
    templateId: dto.templateId,
    templateCode: dto.templateCode,
    documentType: dto.documentType,
    status: dto.status,
    validityStatus: dto.validityStatus,
    originalDocumentId: dto.originalDocumentId,
    editionNumber: dto.editionNumber,
    duplicate: dto.duplicate,
    reissueReason: dto.reissueReason,
    studentId: dto.studentId,
    studentName,
    studentInitials: buildStudentInitials(studentName),
    studentMatricule,
    guardianName: dto.guardianFullName?.trim() || null,
    academicYearLabel: dto.academicYearLabel?.trim() || dto.academicYearCode?.trim() || '2026–2027',
    className: dto.classRoomName?.trim() || dto.classRoomCode?.trim() || 'Non affecté',
    title: dto.title,
    renderedBody: dto.renderedBody,
    renderedFooter: dto.renderedFooter,
    fileName: dto.fileName,
    fileSizeBytes: dto.fileSizeBytes,
    contentSha256: dto.contentSha256,
    feeAmountXof: Math.trunc(dto.feeAmountXof),
    issuedAtUtc: dto.issuedAt,
    validUntilUtc: dto.validUntil,
    revokedAtUtc: dto.revokedAt,
    revocationReason: dto.revocationReason,
  };
}

export function mapSummaryDtoToKpis(dto: SchoolDocsSummaryDto): DocumentsKpiSummary {
  const byType = dto.documentsByType ?? {};
  return {
    totalDocuments: Math.max(0, Math.trunc(dto.totalDocuments)),
    schoolingCertificates: Math.max(0, Math.trunc(byType.SCHOOLING_CERTIFICATE ?? 0)),
    summonsCount: Math.max(0, Math.trunc(byType.SUMMONS ?? 0)),
    revokedDocuments: Math.max(0, Math.trunc(dto.revokedDocuments)),
    validDocuments: Math.max(0, Math.trunc(dto.validDocuments)),
    duplicateDocuments: Math.max(0, Math.trunc(dto.duplicateDocuments)),
    activeTemplates: Math.max(0, Math.trunc(dto.activeTemplates)),
  };
}

export function computeFallbackKpisFromDocuments(
  docs: readonly OfficialDocumentRecord[],
  activeTemplates = 0
): DocumentsKpiSummary {
  let schoolingCertificates = 0;
  let summonsCount = 0;
  let revokedDocuments = 0;
  let validDocuments = 0;
  let duplicateDocuments = 0;

  for (const doc of docs) {
    if (doc.documentType === 'SCHOOLING_CERTIFICATE') {
      schoolingCertificates += 1;
    }
    if (doc.documentType === 'SUMMONS') {
      summonsCount += 1;
    }
    if (doc.status === 'REVOKED' || doc.validityStatus === 'REVOKED') {
      revokedDocuments += 1;
    } else if (doc.validityStatus === 'VALID') {
      validDocuments += 1;
    }
    if (doc.duplicate) {
      duplicateDocuments += 1;
    }
  }

  return {
    totalDocuments: docs.length,
    schoolingCertificates,
    summonsCount,
    revokedDocuments,
    validDocuments,
    duplicateDocuments,
    activeTemplates,
  };
}

export function mapVerificationDtoToResult(dto: DocumentVerificationDto): DocumentVerificationResult {
  return {
    documentId: dto.documentId,
    documentNumber: dto.documentNumber,
    documentType: dto.documentType,
    status: dto.status,
    validityStatus: dto.validityStatus,
    authentic: dto.authentic,
    integrityVerified: dto.integrityVerified,
    duplicate: dto.duplicate,
    editionNumber: dto.editionNumber,
    originalDocumentNumber: dto.originalDocumentNumber,
    reissueReason: dto.reissueReason,
    schoolCode: dto.schoolCode,
    schoolName: dto.schoolName,
    studentFullName: dto.studentFullName?.trim() || 'Élève inscrit',
    studentMatricule: dto.studentMatricule?.trim() || '—',
    academicYearCode: dto.academicYearCode?.trim() || '2026–2027',
    title: dto.title,
    contentSha256: dto.contentSha256,
    issuedAtUtc: dto.issuedAt,
    validUntilUtc: dto.validUntil,
    revokedAtUtc: dto.revokedAt,
    revocationReason: dto.revocationReason,
  };
}

export function buildIssueDocumentPayload(
  input: IssueDocumentInput,
  idempotencyKey: string
): IssueDocumentRequestDto {
  const typeLabel = DOCUMENT_TYPE_LABELS[input.documentType];
  const note = input.note?.trim() ?? '';
  const summonsReason = input.summonsReason?.trim() ?? '';
  const summonsDateTime = input.summonsDateTimeDakar?.trim() ?? '';

  const variables: Record<string, string> = {};
  if (note) {
    variables['note'] = note;
  }
  if (input.documentType === 'SUMMONS') {
    if (summonsReason) {
      variables['summonsReason'] = summonsReason;
    }
    if (summonsDateTime) {
      variables['summonsDateTimeDakar'] = summonsDateTime;
    }
  }

  let body: string | undefined;
  if (!input.templateId) {
    if (input.documentType === 'SUMMONS') {
      const formattedSlot = summonsDateTime
        ? summonsDateTime.replace('T', ' à ') + ' (heure de Dakar)'
        : 'Date à confirmer';
      const noteLine = note ? `\nPrécision : ${note}` : '';
      body = `La Direction invite les parents / tuteurs de {{studentFullName}} ({{studentMatricule}}, {{classRoomName}}) à se présenter le ${formattedSlot}.\nMotif : ${summonsReason || 'Entretien administratif et pédagogique'}.${noteLine}`;
    } else {
      const noteLine = note ? `\nObservation : ${note}` : '';
      body = `La Direction de {{schoolName}} certifie que l'élève {{studentFullName}} (matricule {{studentMatricule}}) est régulièrement inscrit(e) en classe de {{classRoomName}} au titre de l'année scolaire {{academicYearLabel}}.${noteLine}`;
    }
  }

  return {
    ...(input.templateId ? { templateId: input.templateId } : {}),
    documentType: input.documentType,
    studentId: input.studentId.trim(),
    title: input.title?.trim() || typeLabel,
    ...(body ? { body } : {}),
    ...(Object.keys(variables).length > 0 ? { variables } : {}),
    idempotencyKey,
  };
}

export interface VerificationMatrixCell {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

/**
 * Generates deterministic visual QR-style active cells from a verification token
 * so the printable Student ID Card displays a clean, crisp verification code without
 * requiring any third-party QR library.
 */
export function buildVerificationMatrix(token: string): readonly VerificationMatrixCell[] {
  const size = 9;
  let seed = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    seed ^= token.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  // Corner finder markers (3x3 corners for crisp QR aesthetic)
  const paintFinder = (top: number, left: number) => {
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const isBorder = r === 0 || r === 2 || c === 0 || c === 2;
        const isCenter = r === 1 && c === 1;
        grid[top + r][left + c] = isBorder || isCenter;
      }
    }
  };
  paintFinder(0, 0);
  paintFinder(0, size - 3);
  paintFinder(size - 3, 0);

  let state = seed || 1337;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        continue;
      }
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 1) === 1;
    }
  }

  const cells: VerificationMatrixCell[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c]) {
        cells.push({ id: `${r}-${c}`, x: c, y: r });
      }
    }
  }

  return cells;
}
