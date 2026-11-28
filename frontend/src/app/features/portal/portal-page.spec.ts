import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { ProblemDetailError } from '../../core/models/problem-detail.model';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../shared/components/toast/toast.service';
import { InboxApiService } from './data-access/inbox-api.service';
import { PortalApiService } from './data-access/portal-api.service';
import {
  BackendPageResponse,
  ContactPreferenceDto,
  InboxMessageDto,
  IssuedDocumentDto,
  PortalChildProfile,
  PortalOverviewData,
} from './models/portal.model';
import { PortalPageComponent } from './portal-page';

const CHILDREN: readonly PortalChildProfile[] = [
  {
    id: 'stu-1',
    matricule: 'DEMO-2026-101',
    firstName: 'Moussa',
    lastName: 'Diallo-Démo',
    fullName: 'Moussa Diallo-Démo',
    initials: 'MD',
    classRoomName: 'Terminale S2',
    classRoomCode: 'TS2',
    academicYearCode: '2026-2027',
    schoolName: 'Groupe Scolaire Démo',
    schoolCode: 'GSD-01',
    studentStatus: 'ACTIVE',
    birthDateIso: '2009-04-18',
    guardianName: 'Aminata Diallo',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0101',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
  },
  {
    id: 'stu-2',
    matricule: 'DEMO-2026-204',
    firstName: 'Fatou',
    lastName: 'Diallo-Démo',
    fullName: 'Fatou Diallo-Démo',
    initials: 'FD',
    classRoomName: '3ème A',
    classRoomCode: '3A',
    academicYearCode: '2026-2027',
    schoolName: 'Groupe Scolaire Démo',
    schoolCode: 'GSD-01',
    studentStatus: 'ACTIVE',
    birthDateIso: '2012-09-05',
    guardianName: 'Aminata Diallo',
    guardianPhone: '+221 77 000 10 21',
    cardNumber: 'CE-2026-0204',
    cardValidUntilIso: '2027-07-31T23:59:59Z',
  },
];

function makeOverview(child: PortalChildProfile, avg: number, balance: number): PortalOverviewData {
  return {
    periodLabel: 'Trimestre 1 · 2026–2027',
    birthDateIso: child.birthDateIso,
    guardianName: child.guardianName,
    guardianPhone: child.guardianPhone,
    cardNumber: child.cardNumber,
    cardValidUntilIso: child.cardValidUntilIso,
    recentAttendance: [
      {
        id: `att-${child.id}`,
        occurredAtIso: '2026-11-24T08:15:00Z',
        slotLabel: 'Matin (08h–12h)',
        subjectName: 'Mathématiques',
        status: 'LATE',
        lateMinutes: 10,
        detail: 'Retard signalé à l’accueil.',
      },
    ],
    report: {
      schoolCode: child.schoolCode,
      schoolName: child.schoolName,
      studentId: child.id,
      studentMatricule: child.matricule,
      studentFirstName: child.firstName,
      studentLastName: child.lastName,
      studentStatus: child.studentStatus,
      academicYearId: 'ay-1',
      academicYearCode: child.academicYearCode,
      classRoomId: 'cls-1',
      classRoomCode: child.classRoomCode,
      classRoomName: child.classRoomName,
      gradeSummaries: [
        {
          reportCardId: `rc-${child.id}`,
          academicYearId: 'ay-1',
          evaluationPeriodId: 'ep-1',
          classRoomId: 'cls-1',
          studentId: child.id,
          gradingScale: 20,
          generalAverage: avg,
          classAverage: 12.5,
          minClassAverage: 8.0,
          maxClassAverage: 17.5,
          rankInClass: 3,
          classSize: 30,
          tiedRank: false,
          totalCoefficients: 20,
          mention: 'Tableau d’honneur',
          councilDecision: 'Félicitations',
          homeroomAppreciation: 'Élève sérieux.',
          directorAppreciation: 'Bon trimestre.',
          status: 'LOCKED',
          subjects: [
            {
              subjectId: 'sub-math',
              subjectCode: 'MATH',
              subjectName: 'Mathématiques',
              coefficient: 6,
              averageScore: avg,
              classSubjectAverage: 12.0,
              rankInSubject: 2,
              evaluationCount: 3,
              teacherAppreciation: 'Très bien.',
            },
          ],
        },
      ],
      attendanceSummary: {
        studentId: child.id,
        academicYearId: 'ay-1',
        evaluationPeriodId: 'ep-1',
        fromDate: '2026-10-01',
        toDate: '2026-11-26',
        totalSessions: 50,
        presentCount: 49,
        lateCount: 1,
        totalLateMinutes: 10,
        absentCount: 0,
        justifiedAbsenceCount: 0,
        unjustifiedAbsenceCount: 0,
        excusedCount: 0,
        attendanceRatePercent: 98.0,
      },
      financialSummary: {
        studentId: child.id,
        studentMatricule: child.matricule,
        studentFirstName: child.firstName,
        studentLastName: child.lastName,
        academicYearId: 'ay-1',
        totalGrossXof: 400000,
        totalDiscountXof: 0,
        totalNetXof: 400000,
        totalPaidXof: 400000 - balance,
        totalBalanceXof: balance,
        ledgerBalanceXof: balance,
        issuedInvoiceCount: 2,
        overdueInstallmentCount: balance > 0 ? 1 : 0,
      },
      issuedDocumentsCount: 1,
      generatedAt: '2026-11-26T09:00:00Z',
    },
  };
}

const MOCK_DOCS: readonly IssuedDocumentDto[] = [
  {
    id: 'doc-1',
    documentNumber: 'CERT-2026-001',
    verificationToken: 'VRF-001',
    templateId: 'tpl-1',
    templateCode: 'CERT',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-1',
    studentFullName: 'Moussa Diallo-Démo',
    studentMatricule: 'DEMO-2026-101',
    enrollmentId: null,
    guardianId: null,
    guardianFullName: null,
    academicYearId: 'ay-1',
    academicYearCode: '2026-2027',
    academicYearLabel: '2026–2027',
    classRoomId: 'cls-1',
    classRoomCode: 'TS2',
    classRoomName: 'Terminale S2',
    title: 'Certificat de scolarité 2026–2027',
    renderedBody: null,
    renderedFooter: null,
    contentType: 'application/pdf',
    fileName: 'certificat-2026.pdf',
    fileSizeBytes: 120000,
    contentSha256: null,
    feeAmountXof: 0,
    issuedAt: '2026-10-12T10:00:00Z',
    issuedBy: null,
    validUntil: '2027-07-31T23:59:59Z',
    revokedAt: null,
    revokedBy: null,
    revocationReason: null,
  },
];

const MOCK_MESSAGES: readonly InboxMessageDto[] = [
  {
    id: 'msg-1',
    campaignId: 'c-1',
    category: 'REPORT_CARD_PUBLISHED',
    relatedStudentId: 'stu-1',
    subject: 'Bulletin T1 disponible',
    body: 'Le bulletin du trimestre 1 est en ligne.',
    status: 'DELIVERED',
    read: false,
    deliveredAt: '2026-11-26T08:00:00Z',
    readAt: null,
    createdAt: '2026-11-26T08:00:00Z',
  },
];

const MOCK_PREFS: ContactPreferenceDto = {
  id: 'pref-1',
  contactType: 'GUARDIAN',
  contactId: 'usr-parent',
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
  consentRecordedAt: '2026-10-01T10:00:00Z',
  customized: true,
};

describe('PortalPageComponent', () => {
  let portalApiMock: {
    listChildren: ReturnType<typeof vi.fn>;
    getStudentOverview: ReturnType<typeof vi.fn>;
    listDocuments: ReturnType<typeof vi.fn>;
    downloadDocument: ReturnType<typeof vi.fn>;
    getMyPreferences: ReturnType<typeof vi.fn>;
    updateMyPreferences: ReturnType<typeof vi.fn>;
  };
  let inboxApiMock: {
    listMessages: ReturnType<typeof vi.fn>;
    getUnreadCount: ReturnType<typeof vi.fn>;
    markAsRead: ReturnType<typeof vi.fn>;
    markAllAsRead: ReturnType<typeof vi.fn>;
  };

  function setupTestBed(role: 'PARENT' | 'STUDENT' = 'PARENT'): {
    router: Router;
    themeService: ThemeService;
    toastService: ToastService;
  } {
    portalApiMock = {
      listChildren: vi.fn(
        (): Observable<readonly PortalChildProfile[]> =>
          of(role === 'STUDENT' ? [CHILDREN[0]] : CHILDREN)
      ),
      getStudentOverview: vi.fn((studentId: string) =>
        studentId === 'stu-2'
          ? of(makeOverview(CHILDREN[1], 14.15, 0))
          : of(makeOverview(CHILDREN[0], 15.4, 75000))
      ),
      listDocuments: vi.fn(
        (): Observable<BackendPageResponse<IssuedDocumentDto>> =>
          of({
            content: MOCK_DOCS,
            page: 0,
            size: 20,
            totalElements: MOCK_DOCS.length,
            totalPages: 1,
            first: true,
            last: true,
          })
      ),
      downloadDocument: vi.fn(() =>
        of({
          blob: new Blob(['PDF'], { type: 'application/pdf' }),
          fileName: 'certificat-2026.pdf',
          contentType: 'application/pdf',
        })
      ),
      getMyPreferences: vi.fn(() => of(MOCK_PREFS)),
      updateMyPreferences: vi.fn((payload) => of({ ...MOCK_PREFS, ...payload })),
    };

    inboxApiMock = {
      listMessages: vi.fn(() =>
        of({
          content: MOCK_MESSAGES,
          page: 0,
          size: 20,
          totalElements: MOCK_MESSAGES.length,
          totalPages: 1,
          first: true,
          last: true,
        })
      ),
      getUnreadCount: vi.fn(() => of({ unreadCount: 1 })),
      markAsRead: vi.fn((id: string) =>
        of({ ...MOCK_MESSAGES[0], id, read: true, status: 'READ' as const })
      ),
      markAllAsRead: vi.fn(() => of({ markedCount: 1 })),
    };

    TestBed.configureTestingModule({
      imports: [PortalPageComponent],
      providers: [
        provideRouter([{ path: 'portal', component: PortalPageComponent }]),
        { provide: PortalApiService, useValue: portalApiMock },
        { provide: InboxApiService, useValue: inboxApiMock },
      ],
    });

    const authService = TestBed.inject(AuthService);
    authService.setSession('tok-memory', {
      id: `usr-${role.toLowerCase()}`,
      fullName: role === 'PARENT' ? 'Aminata Diallo' : 'Moussa Diallo-Démo',
      email: `${role.toLowerCase()}@ecole-demo.invalid`,
      role,
      tenantId: 'tenant-1',
      tenantName: 'Groupe Scolaire Démo',
    });

    return {
      router: TestBed.inject(Router),
      themeService: TestBed.inject(ThemeService),
      toastService: TestBed.inject(ToastService),
    };
  }

  it('renders 4 KPI cards with neutral ink, multi-child selector for PARENT, and digital student card', async () => {
    setupTestBed('PARENT');
    const fixture = TestBed.createComponent(PortalPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const statCards = el.querySelectorAll('app-stat-card');
    expect(statCards.length).toBe(4);
    expect(el.textContent).toContain('Moyenne générale');
    expect(el.textContent).toContain('15,40 / 20');
    expect(el.textContent).toContain('Taux de présence');
    expect(el.textContent).toContain('Solde scolarité (FCFA)');
    expect(el.textContent).toContain('75\u00A0000 FCFA');
    expect(el.textContent).toContain('Messages non lus');

    // Child switcher visible for parent with 2 children
    const childSelector = el.querySelector('[data-testid="child-selector"]');
    expect(childSelector).not.toBeNull();

    // Switch to 2nd child
    const childButtons = childSelector!.querySelectorAll<HTMLButtonElement>('button');
    expect(childButtons.length).toBe(2);
    childButtons[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(portalApiMock.getStudentOverview).toHaveBeenCalledWith('stu-2');
    expect(el.textContent).toContain('14,15 / 20');
    expect(el.textContent).toContain('0 FCFA');

    // Digital student card present
    expect(el.querySelector('[data-testid="digital-student-card"]')).not.toBeNull();
  });

  it('hides child selector for STUDENT role with a single profile', async () => {
    setupTestBed('STUDENT');
    const fixture = TestBed.createComponent(PortalPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Mon espace élève');
    expect(el.querySelector('[data-testid="child-selector"]')).toBeNull();
  });

  it('synchronizes tabs with URL query param and allows marking messages read & updating preferences', async () => {
    const { router, themeService, toastService } = setupTestBed('PARENT');
    const navSpy = vi.spyOn(router, 'navigate');
    const toastSpy = vi.spyOn(toastService, 'success');

    const fixture = TestBed.createComponent(PortalPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    // Switch to Documents tab
    el.querySelector<HTMLButtonElement>('#tab-documents')?.click();
    fixture.detectChanges();
    expect(navSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { tab: 'documents' } })
    );
    expect(el.querySelector('[data-testid="portal-documents-table"]')).not.toBeNull();

    // Switch to Inbox tab and mark all read
    el.querySelector<HTMLButtonElement>('#tab-inbox')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const markAllBtn = el.querySelector<HTMLButtonElement>('[data-testid="mark-all-read-btn"]');
    expect(markAllBtn).not.toBeNull();
    markAllBtn!.click();
    fixture.detectChanges();
    expect(inboxApiMock.markAllAsRead).toHaveBeenCalledTimes(1);
    expect(toastSpy).toHaveBeenCalled();

    // Switch to Preferences tab, toggle dark theme & save preferences
    el.querySelector<HTMLButtonElement>('#tab-preferences')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    themeService.setTheme('dark');
    expect(themeService.isDark()).toBe(true);

    const saveBtn = el.querySelector<HTMLButtonElement>('[data-testid="save-preferences-btn"]');
    expect(saveBtn).not.toBeNull();
    saveBtn!.click();
    fixture.detectChanges();
    expect(portalApiMock.updateMyPreferences).toHaveBeenCalledTimes(1);
  });

  it('renders RFC 9457 error state with copyable requestId and displays offline banner', async () => {
    setupTestBed('PARENT');
    portalApiMock.listChildren.mockReturnValue(
      throwError(
        () =>
          new ProblemDetailError({
            type: 'urn:ecole:problem:internal',
            title: 'Service indisponible',
            status: 503,
            detail: 'Impossible de charger les dossiers famille.',
            requestId: 'req-portal-503-xyz',
          })
      )
    );

    const fixture = TestBed.createComponent(PortalPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    expect(el.textContent).toContain('req-portal-503-xyz');
    expect(el.textContent).toContain('Réessayer');

    window.dispatchEvent(new Event('offline'));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="portal-offline-banner"]')).not.toBeNull();
    window.dispatchEvent(new Event('online'));
  });
});
