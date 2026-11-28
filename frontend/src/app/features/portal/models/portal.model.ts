import { BadgeTone } from '../../../shared/components/status-badge/status-badge';

export type PortalTab = 'overview' | 'documents' | 'inbox' | 'preferences';

export const PORTAL_TABS: readonly PortalTab[] = ['overview', 'documents', 'inbox', 'preferences'];

export function parsePortalTab(raw: string | null | undefined): PortalTab {
  if (raw === 'overview' || raw === 'documents' || raw === 'inbox' || raw === 'preferences') {
    return raw;
  }
  return 'overview';
}

export interface BackendPageResponse<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

/* ============================================================================
 * Communication / Inbox DTOs (InAppInboxController & ContactPreferenceController)
 * ========================================================================== */

export type MessageCategory =
  | 'GENERAL'
  | 'ABSENCE_ALERT'
  | 'PAYMENT_RECEIPT'
  | 'PAYMENT_DUE_REMINDER'
  | 'REPORT_CARD_PUBLISHED'
  | 'CENTER_SESSION'
  | 'SUMMONS'
  | 'ANNOUNCEMENT'
  | 'CUSTOM';

export type DeliveryStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED' | 'READ';

export type CommunicationChannel = 'IN_APP' | 'SMS' | 'WHATSAPP' | 'EMAIL';

export type RecipientType = 'USER' | 'GUARDIAN' | 'STUDENT' | 'TEACHER';

export type ConsentSource = 'USER_PORTAL' | 'ENROLLMENT_FORM' | 'ADMIN_BACKOFFICE' | 'SYSTEM_DEFAULT';

export interface InboxMessageDto {
  readonly id: string;
  readonly campaignId: string | null;
  readonly category: MessageCategory;
  readonly relatedStudentId: string | null;
  readonly subject: string;
  readonly body: string;
  readonly status: DeliveryStatus;
  readonly read: boolean;
  readonly deliveredAt: string | null;
  readonly readAt: string | null;
  readonly createdAt: string;
}

export interface UnreadCountDto {
  readonly unreadCount: number;
}

export interface MarkAllReadDto {
  readonly markedCount: number;
}

export interface InboxListQuery {
  readonly unreadOnly?: boolean;
  readonly category?: MessageCategory | 'ALL';
  readonly page?: number;
  readonly size?: number;
  readonly sortBy?: string;
  readonly direction?: 'ASC' | 'DESC';
}

export interface ContactPreferenceDto {
  readonly id: string | null;
  readonly contactType: RecipientType | string;
  readonly contactId: string;
  readonly inAppEnabled: boolean;
  readonly smsEnabled: boolean;
  readonly whatsappEnabled: boolean;
  readonly emailEnabled: boolean;
  readonly marketingOptIn: boolean;
  readonly preferredChannel: CommunicationChannel;
  readonly preferredLanguage: string;
  readonly quietHoursStart: string | null;
  readonly quietHoursEnd: string | null;
  readonly consentSource: ConsentSource | string | null;
  readonly consentRecordedAt: string | null;
  readonly customized: boolean;
}

export interface UpdateMyPreferenceRequestDto {
  readonly inAppEnabled: boolean;
  readonly smsEnabled: boolean;
  readonly whatsappEnabled: boolean;
  readonly emailEnabled: boolean;
  readonly marketingOptIn: boolean;
  readonly preferredChannel: CommunicationChannel;
  readonly preferredLanguage: string;
  readonly quietHoursStart: string | null;
  readonly quietHoursEnd: string | null;
}

/* ============================================================================
 * Reporting Student Overview DTOs (ReportingController)
 * ========================================================================== */

export interface SubjectGradeSummaryDto {
  readonly subjectId: string;
  readonly subjectCode: string;
  readonly subjectName: string;
  readonly coefficient: number;
  readonly averageScore: number | null;
  readonly classSubjectAverage: number | null;
  readonly rankInSubject: number | null;
  readonly evaluationCount: number;
  readonly teacherAppreciation: string | null;
}

export interface StudentPeriodGradeSummaryDto {
  readonly reportCardId: string;
  readonly academicYearId: string;
  readonly evaluationPeriodId: string;
  readonly classRoomId: string;
  readonly studentId: string;
  readonly gradingScale: number;
  readonly generalAverage: number | null;
  readonly classAverage: number | null;
  readonly minClassAverage: number | null;
  readonly maxClassAverage: number | null;
  readonly rankInClass: number | null;
  readonly classSize: number;
  readonly tiedRank: boolean;
  readonly totalCoefficients: number;
  readonly mention: string | null;
  readonly councilDecision: string | null;
  readonly homeroomAppreciation: string | null;
  readonly directorAppreciation: string | null;
  readonly status: string;
  readonly subjects: readonly SubjectGradeSummaryDto[];
}

export interface StudentAttendanceSummaryDto {
  readonly studentId: string;
  readonly academicYearId: string | null;
  readonly evaluationPeriodId: string | null;
  readonly fromDate: string | null;
  readonly toDate: string | null;
  readonly totalSessions: number;
  readonly presentCount: number;
  readonly lateCount: number;
  readonly totalLateMinutes: number;
  readonly absentCount: number;
  readonly justifiedAbsenceCount: number;
  readonly unjustifiedAbsenceCount: number;
  readonly excusedCount: number;
  readonly attendanceRatePercent: number | null;
}

export interface StudentFinancialSummaryDto {
  readonly studentId: string;
  readonly studentMatricule: string;
  readonly studentFirstName: string;
  readonly studentLastName: string;
  readonly academicYearId: string | null;
  readonly totalGrossXof: number;
  readonly totalDiscountXof: number;
  readonly totalNetXof: number;
  readonly totalPaidXof: number;
  readonly totalBalanceXof: number;
  readonly ledgerBalanceXof: number;
  readonly issuedInvoiceCount: number;
  readonly overdueInstallmentCount: number;
}

export interface StudentOverviewReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly studentId: string;
  readonly studentMatricule: string;
  readonly studentFirstName: string;
  readonly studentLastName: string;
  readonly studentStatus: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly classRoomId: string | null;
  readonly classRoomCode: string | null;
  readonly classRoomName: string | null;
  readonly gradeSummaries: readonly StudentPeriodGradeSummaryDto[];
  readonly attendanceSummary: StudentAttendanceSummaryDto | null;
  readonly financialSummary: StudentFinancialSummaryDto | null;
  readonly issuedDocumentsCount: number;
  readonly generatedAt: string;
}

/* ============================================================================
 * SchoolDocs DTOs (IssuedDocumentController)
 * ========================================================================== */

export type DocumentType =
  | 'SCHOOLING_CERTIFICATE'
  | 'ENROLLMENT_ATTESTATION'
  | 'ATTENDANCE_ATTESTATION'
  | 'SUCCESS_ATTESTATION'
  | 'SUMMONS'
  | 'CUSTOM_ADMINISTRATIVE';

export type DocumentStatus = 'ISSUED' | 'REVOKED';

export type DocumentValidityStatus = 'VALID' | 'EXPIRED' | 'REVOKED';

export interface IssuedDocumentDto {
  readonly id: string;
  readonly documentNumber: string;
  readonly verificationToken: string;
  readonly templateId: string | null;
  readonly templateCode: string | null;
  readonly documentType: DocumentType;
  readonly status: DocumentStatus;
  readonly validityStatus: DocumentValidityStatus;
  readonly originalDocumentId: string | null;
  readonly editionNumber: number;
  readonly duplicate: boolean;
  readonly reissueReason: string | null;
  readonly studentId: string | null;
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
  readonly renderedBody: string | null;
  readonly renderedFooter: string | null;
  readonly contentType: string;
  readonly fileName: string;
  readonly fileSizeBytes: number;
  readonly contentSha256: string | null;
  readonly feeAmountXof: number;
  readonly issuedAt: string;
  readonly issuedBy: string | null;
  readonly validUntil: string | null;
  readonly revokedAt: string | null;
  readonly revokedBy: string | null;
  readonly revocationReason: string | null;
}

export interface PortalDocumentsQuery {
  readonly studentId?: string;
  readonly documentType?: DocumentType | 'ALL';
  readonly search?: string;
  readonly page?: number;
  readonly size?: number;
}

export interface DownloadedDocumentFile {
  readonly blob: Blob;
  readonly fileName: string;
  readonly contentType: string;
}

/* ============================================================================
 * Portal UI Models
 * ========================================================================== */

export interface PortalChildProfile {
  readonly id: string;
  readonly matricule: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly fullName: string;
  readonly initials: string;
  readonly classRoomName: string;
  readonly classRoomCode: string;
  readonly academicYearCode: string;
  readonly schoolName: string;
  readonly schoolCode: string;
  readonly studentStatus: string;
  readonly birthDateIso: string | null;
  readonly guardianName: string | null;
  readonly guardianPhone: string | null;
  readonly cardNumber: string;
  readonly cardValidUntilIso: string;
}

export type PortalAttendanceEventStatus = 'ABSENT_UNJUSTIFIED' | 'ABSENT_JUSTIFIED' | 'LATE';

export interface PortalAttendanceEvent {
  readonly id: string;
  readonly occurredAtIso: string;
  readonly slotLabel: string;
  readonly subjectName: string;
  readonly status: PortalAttendanceEventStatus;
  readonly lateMinutes: number | null;
  readonly detail: string;
}

export interface PortalOverviewData {
  readonly report: StudentOverviewReportViewDto;
  readonly periodLabel: string;
  readonly recentAttendance: readonly PortalAttendanceEvent[];
  readonly birthDateIso: string | null;
  readonly guardianName: string | null;
  readonly guardianPhone: string | null;
  readonly cardNumber: string;
  readonly cardValidUntilIso: string;
}

export interface PortalBackendStudentItemDto {
  readonly id: string;
  readonly matricule: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly status: string;
  readonly birthDate?: string | null;
  readonly classRoomName?: string | null;
  readonly classRoomCode?: string | null;
  readonly academicYearCode?: string | null;
}

/* ============================================================================
 * Formatting & Metadata Helpers
 * ========================================================================== */

const SCORE_FORMATTER = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const PERCENT_FORMATTER = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function buildInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'EL';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function formatScoreFr(score: number | null | undefined, scale = 20): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return '—';
  }
  return `${SCORE_FORMATTER.format(score)} / ${scale}`;
}

export function formatPercentFr(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${PERCENT_FORMATTER.format(value)}\u00A0%`;
}

export function formatFileSizeFr(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '—';
  }
  if (bytes < 1024) {
    return `${Math.trunc(bytes)} o`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export function getDocumentTypeLabel(type: DocumentType): string {
  const map: Record<DocumentType, string> = {
    SCHOOLING_CERTIFICATE: 'Certificat de scolarité',
    ENROLLMENT_ATTESTATION: "Attestation d'inscription",
    ATTENDANCE_ATTESTATION: "Attestation d'assiduité",
    SUCCESS_ATTESTATION: 'Attestation de réussite',
    SUMMONS: 'Convocation',
    CUSTOM_ADMINISTRATIVE: 'Document administratif',
  };
  return map[type] ?? 'Document';
}

export function getDocumentTypeTone(type: DocumentType): BadgeTone {
  switch (type) {
    case 'SUMMONS':
      return 'warning';
    case 'SUCCESS_ATTESTATION':
      return 'success';
    case 'SCHOOLING_CERTIFICATE':
    case 'ENROLLMENT_ATTESTATION':
      return 'info';
    default:
      return 'neutral';
  }
}

export function getDocumentValidityMeta(status: DocumentValidityStatus): {
  readonly label: string;
  readonly tone: BadgeTone;
} {
  switch (status) {
    case 'VALID':
      return { label: 'Valide', tone: 'success' };
    case 'EXPIRED':
      return { label: 'Expiré', tone: 'warning' };
    case 'REVOKED':
      return { label: 'Révoqué', tone: 'error' };
  }
}

export function getMessageCategoryMeta(category: MessageCategory): {
  readonly label: string;
  readonly tone: BadgeTone;
} {
  switch (category) {
    case 'REPORT_CARD_PUBLISHED':
      return { label: 'Bulletin', tone: 'info' };
    case 'ABSENCE_ALERT':
      return { label: 'Absence', tone: 'error' };
    case 'PAYMENT_RECEIPT':
      return { label: 'Reçu paiement', tone: 'success' };
    case 'PAYMENT_DUE_REMINDER':
      return { label: 'Échéance', tone: 'warning' };
    case 'SUMMONS':
      return { label: 'Convocation', tone: 'warning' };
    case 'ANNOUNCEMENT':
      return { label: 'Annonce', tone: 'info' };
    case 'CENTER_SESSION':
      return { label: 'Séance soutien', tone: 'neutral' };
    case 'GENERAL':
    case 'CUSTOM':
    default:
      return { label: 'Information', tone: 'neutral' };
  }
}

export function getAttendanceEventMeta(status: PortalAttendanceEventStatus): {
  readonly label: string;
  readonly tone: BadgeTone;
} {
  switch (status) {
    case 'ABSENT_JUSTIFIED':
      return { label: 'Absence justifiée', tone: 'success' };
    case 'ABSENT_UNJUSTIFIED':
      return { label: 'Non justifiée', tone: 'error' };
    case 'LATE':
      return { label: 'Retard', tone: 'warning' };
  }
}

export function getChannelLabel(channel: CommunicationChannel): string {
  const labels: Record<CommunicationChannel, string> = {
    IN_APP: 'Notification In-App',
    SMS: 'SMS',
    WHATSAPP: 'WhatsApp',
    EMAIL: 'E-mail',
  };
  return labels[channel];
}
