import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  ContactPreferenceDto,
  InboxMessageDto,
  IssuedDocumentDto,
  StudentOverviewReportViewDto,
} from '../models/portal.model';
import { InboxApiService } from './inbox-api.service';
import { PortalApiService } from './portal-api.service';
import {
  INBOX_DEMO_FALLBACK,
  InboxDemoFallback,
  PORTAL_DEMO_FALLBACK,
  PortalDemoFallback,
} from './portal-demo-fallback.token';

const MOCK_OVERVIEW_DTO: StudentOverviewReportViewDto = {
  schoolCode: 'LYC-DKR-01',
  schoolName: 'Lycée Excellence Dakar',
  studentId: 'stu-101',
  studentMatricule: 'DKR-2026-101',
  studentFirstName: 'Moussa',
  studentLastName: 'Diallo',
  studentStatus: 'ACTIVE',
  academicYearId: 'ay-1',
  academicYearCode: '2026-2027',
  classRoomId: 'cls-1',
  classRoomCode: 'TS2',
  classRoomName: 'Terminale S2',
  gradeSummaries: [],
  attendanceSummary: {
    studentId: 'stu-101',
    academicYearId: 'ay-1',
    evaluationPeriodId: null,
    fromDate: '2026-10-01',
    toDate: '2026-11-26',
    totalSessions: 40,
    presentCount: 39,
    lateCount: 1,
    totalLateMinutes: 10,
    absentCount: 0,
    justifiedAbsenceCount: 0,
    unjustifiedAbsenceCount: 0,
    excusedCount: 0,
    attendanceRatePercent: 97.5,
  },
  financialSummary: {
    studentId: 'stu-101',
    studentMatricule: 'DKR-2026-101',
    studentFirstName: 'Moussa',
    studentLastName: 'Diallo',
    academicYearId: 'ay-1',
    totalGrossXof: 400000,
    totalDiscountXof: 0,
    totalNetXof: 400000,
    totalPaidXof: 350000,
    totalBalanceXof: 50000,
    ledgerBalanceXof: 50000,
    issuedInvoiceCount: 2,
    overdueInstallmentCount: 0,
  },
  issuedDocumentsCount: 2,
  generatedAt: '2026-11-26T10:00:00Z',
};

const MOCK_DOC_DTO: IssuedDocumentDto = {
  id: 'doc-1',
  documentNumber: 'CERT-2026-001',
  verificationToken: 'VRF-001',
  templateId: null,
  templateCode: 'CERT_SCOL',
  documentType: 'SCHOOLING_CERTIFICATE',
  status: 'ISSUED',
  validityStatus: 'VALID',
  originalDocumentId: null,
  editionNumber: 1,
  duplicate: false,
  reissueReason: null,
  studentId: 'stu-101',
  studentFullName: 'Moussa Diallo',
  studentMatricule: 'DKR-2026-101',
  enrollmentId: null,
  guardianId: null,
  guardianFullName: null,
  academicYearId: 'ay-1',
  academicYearCode: '2026-2027',
  academicYearLabel: '2026–2027',
  classRoomId: 'cls-1',
  classRoomCode: 'TS2',
  classRoomName: 'Terminale S2',
  title: 'Certificat de scolarité',
  renderedBody: null,
  renderedFooter: null,
  contentType: 'application/pdf',
  fileName: 'certificat-scolarite.pdf',
  fileSizeBytes: 92160,
  contentSha256: null,
  feeAmountXof: 0,
  issuedAt: '2026-10-15T10:00:00Z',
  issuedBy: null,
  validUntil: '2027-07-31T23:59:59Z',
  revokedAt: null,
  revokedBy: null,
  revocationReason: null,
};

const MOCK_PREFERENCE_DTO: ContactPreferenceDto = {
  id: 'pref-1',
  contactType: 'GUARDIAN',
  contactId: 'gua-1',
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
  consentRecordedAt: '2026-10-05T10:00:00Z',
  customized: true,
};

const MOCK_INBOX_MESSAGE: InboxMessageDto = {
  id: 'del-1',
  campaignId: 'camp-1',
  category: 'REPORT_CARD_PUBLISHED',
  relatedStudentId: 'stu-101',
  subject: 'Bulletin publié',
  body: 'Votre bulletin est prêt.',
  status: 'DELIVERED',
  read: false,
  deliveredAt: '2026-11-26T09:00:00Z',
  readAt: null,
  createdAt: '2026-11-26T09:00:00Z',
};

describe('PortalApiService & InboxApiService', () => {
  let portalApi: PortalApiService;
  let inboxApi: InboxApiService;
  let httpMock: HttpTestingController;
  let portalFallbackMock: PortalDemoFallback;
  let inboxFallbackMock: InboxDemoFallback;

  beforeEach(() => {
    portalFallbackMock = {
      isDemoSessionActive: vi.fn(() => false),
      listChildren: vi.fn(() => of([])),
      getStudentOverview: vi.fn(() =>
        of({
          report: MOCK_OVERVIEW_DTO,
          periodLabel: 'Trimestre 1',
          recentAttendance: [],
          birthDateIso: null,
          guardianName: null,
          guardianPhone: null,
          cardNumber: 'CE-001',
          cardValidUntilIso: '2027-07-31T23:59:59Z',
        })
      ),
      listDocuments: vi.fn(() =>
        of({
          content: [],
          page: 0,
          size: 20,
          totalElements: 0,
          totalPages: 0,
          first: true,
          last: true,
        })
      ),
      downloadDocument: vi.fn(() =>
        of({
          blob: new Blob(['demo']),
          fileName: 'demo.txt',
          contentType: 'text/plain',
        })
      ),
      getMyPreferences: vi.fn(() => of(MOCK_PREFERENCE_DTO)),
      updateMyPreferences: vi.fn(() => of(MOCK_PREFERENCE_DTO)),
    };

    inboxFallbackMock = {
      isDemoSessionActive: vi.fn(() => false),
      listMessages: vi.fn(() =>
        of({
          content: [],
          page: 0,
          size: 20,
          totalElements: 0,
          totalPages: 0,
          first: true,
          last: true,
        })
      ),
      getUnreadCount: vi.fn(() => of({ unreadCount: 0 })),
      markAsRead: vi.fn(() => of({ ...MOCK_INBOX_MESSAGE, read: true, status: 'READ' as const })),
      markAllAsRead: vi.fn(() => of({ markedCount: 1 })),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PORTAL_DEMO_FALLBACK, useValue: portalFallbackMock },
        { provide: INBOX_DEMO_FALLBACK, useValue: inboxFallbackMock },
      ],
    });

    portalApi = TestBed.inject(PortalApiService);
    inboxApi = TestBed.inject(InboxApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls GET /api/v1/reporting/students/{id}/overview without any tenantId param or header', () => {
    let resultSchoolName = '';
    portalApi.getStudentOverview('stu-101').subscribe((res) => {
      resultSchoolName = res.report.schoolName;
    });

    const req = httpMock.expectOne('/api/v1/reporting/students/stu-101/overview');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('tenantId')).toBe(false);
    expect(req.request.headers.has('X-Tenant-Id')).toBe(false);
    req.flush(MOCK_OVERVIEW_DTO);

    expect(resultSchoolName).toBe('Lycée Excellence Dakar');
  });

  it('calls GET /api/v1/schooldocs/documents with studentId and documentType filters and downloads blobs', () => {
    let docsCount = 0;
    portalApi
      .listDocuments({
        studentId: 'stu-101',
        documentType: 'SCHOOLING_CERTIFICATE',
        page: 0,
        size: 10,
      })
      .subscribe((res) => {
        docsCount = res.content.length;
      });

    const listReq = httpMock.expectOne((r) => r.url === '/api/v1/schooldocs/documents');
    expect(listReq.request.method).toBe('GET');
    expect(listReq.request.params.get('studentId')).toBe('stu-101');
    expect(listReq.request.params.get('documentType')).toBe('SCHOOLING_CERTIFICATE');
    expect(listReq.request.params.has('tenantId')).toBe(false);
    listReq.flush({
      content: [MOCK_DOC_DTO],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    expect(docsCount).toBe(1);

    let downloadedName = '';
    portalApi.downloadDocument('doc-1', 'fallback.pdf').subscribe((file) => {
      downloadedName = file.fileName;
    });

    const dlReq = httpMock.expectOne('/api/v1/schooldocs/documents/doc-1/download');
    expect(dlReq.request.method).toBe('GET');
    expect(dlReq.request.responseType).toBe('blob');
    dlReq.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
      headers: new HttpHeaders({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="certificat-officiel.pdf"',
      }),
    });
    expect(downloadedName).toBe('certificat-officiel.pdf');
  });

  it('reads and updates /api/v1/communication/preferences/me without tenantId', () => {
    let channel = '';
    portalApi.getMyPreferences().subscribe((pref) => {
      channel = pref.preferredChannel;
    });
    const getReq = httpMock.expectOne('/api/v1/communication/preferences/me');
    expect(getReq.request.method).toBe('GET');
    getReq.flush(MOCK_PREFERENCE_DTO);
    expect(channel).toBe('WHATSAPP');

    let updatedLang = '';
    portalApi
      .updateMyPreferences({
        inAppEnabled: true,
        smsEnabled: false,
        whatsappEnabled: true,
        emailEnabled: true,
        marketingOptIn: false,
        preferredChannel: 'EMAIL',
        preferredLanguage: 'wo',
        quietHoursStart: '22:00',
        quietHoursEnd: '06:30',
      })
      .subscribe((pref) => {
        updatedLang = pref.preferredLanguage;
      });

    const putReq = httpMock.expectOne('/api/v1/communication/preferences/me');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).not.toHaveProperty('tenantId');
    putReq.flush({ ...MOCK_PREFERENCE_DTO, preferredLanguage: 'wo' });
    expect(updatedLang).toBe('wo');
  });

  it('calls InAppInboxController endpoints: list, unread-count, mark read, read-all', () => {
    let unread = -1;
    inboxApi.getUnreadCount().subscribe((res) => {
      unread = res.unreadCount;
    });
    const countReq = httpMock.expectOne('/api/v1/communication/inbox/unread-count');
    expect(countReq.request.method).toBe('GET');
    countReq.flush({ unreadCount: 3 });
    expect(unread).toBe(3);

    let listLength = 0;
    inboxApi.listMessages({ unreadOnly: true, category: 'SUMMONS', page: 0, size: 15 }).subscribe((res) => {
      listLength = res.content.length;
    });
    const listReq = httpMock.expectOne((r) => r.url === '/api/v1/communication/inbox');
    expect(listReq.request.params.get('unreadOnly')).toBe('true');
    expect(listReq.request.params.get('category')).toBe('SUMMONS');
    expect(listReq.request.params.has('tenantId')).toBe(false);
    listReq.flush({
      content: [MOCK_INBOX_MESSAGE],
      page: 0,
      size: 15,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    expect(listLength).toBe(1);

    let isNowRead = false;
    inboxApi.markAsRead('del-1').subscribe((msg) => {
      isNowRead = msg.read;
    });
    const readReq = httpMock.expectOne('/api/v1/communication/inbox/del-1/read');
    expect(readReq.request.method).toBe('POST');
    readReq.flush({ ...MOCK_INBOX_MESSAGE, status: 'READ', read: true });
    expect(isNowRead).toBe(true);

    let markedCount = 0;
    inboxApi.markAllAsRead().subscribe((res) => {
      markedCount = res.markedCount;
    });
    const readAllReq = httpMock.expectOne('/api/v1/communication/inbox/read-all');
    expect(readAllReq.request.method).toBe('POST');
    readAllReq.flush({ markedCount: 2 });
    expect(markedCount).toBe(2);
  });

  it('uses dev fallback only when demo session is active and no backend X-Request-Id is present', () => {
    vi.mocked(portalFallbackMock.isDemoSessionActive).mockReturnValue(true);

    let fallbackUsed = false;
    portalApi.getStudentOverview('stu-101').subscribe((res) => {
      fallbackUsed = res.cardNumber === 'CE-001';
    });

    const req1 = httpMock.expectOne('/api/v1/reporting/students/stu-101/overview');
    req1.flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
    expect(fallbackUsed).toBe(true);

    let propagatedError = false;
    portalApi.getStudentOverview('stu-101').subscribe({
      error: () => {
        propagatedError = true;
      },
    });
    const req2 = httpMock.expectOne('/api/v1/reporting/students/stu-101/overview');
    req2.flush(
      { title: 'Erreur serveur', status: 503, detail: 'Panne réelle' },
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: new HttpHeaders({ 'X-Request-Id': 'req-backend-real-999' }),
      }
    );
    expect(propagatedError).toBe(true);
  });
});
