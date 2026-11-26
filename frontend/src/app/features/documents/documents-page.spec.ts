import { ChangeDetectionStrategy, reflectComponentType } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProblemDetailError } from '../../core/models/problem-detail.model';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { ToastService } from '../../shared/components/toast/toast.service';
import { StudentsApiService } from '../students/data-access/students-api.service';
import { StudentsPageResult } from '../students/models/students.model';
import { DocumentsApiService } from './data-access/documents-api.service';
import { DocumentsPageComponent } from './documents-page';
import {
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
} from './models/documents.model';

const SAMPLE_KPIS: DocumentsKpiSummary = {
  totalDocuments: 14,
  schoolingCertificates: 6,
  summonsCount: 4,
  revokedDocuments: 2,
  validDocuments: 12,
  duplicateDocuments: 3,
  activeTemplates: 2,
};

const SAMPLE_TEMPLATES: readonly DocumentTemplateDto[] = [
  {
    id: 'tpl-1',
    code: 'CERT-SCOL-FR',
    name: 'Certificat de scolarité standard',
    description: null,
    documentType: 'SCHOOLING_CERTIFICATE',
    language: 'fr',
    titleTemplate: 'Certificat de scolarité',
    bodyTemplate: 'Certifie la scolarité.',
    footerTemplate: 'Fait à Dakar.',
    defaultValidityDays: 180,
    feeAmountXof: 1000,
    active: true,
    declaredVariables: [],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'tpl-2',
    code: 'CONVOC-FR',
    name: 'Convocation parents',
    description: null,
    documentType: 'SUMMONS',
    language: 'fr',
    titleTemplate: 'Convocation',
    bodyTemplate: 'Convocation des parents.',
    footerTemplate: 'Direction.',
    defaultValidityDays: 30,
    feeAmountXof: 0,
    active: true,
    declaredVariables: [],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
];

const SAMPLE_DOCUMENTS: readonly OfficialDocumentRecord[] = [
  {
    id: 'doc-1',
    documentNumber: 'DOC-2026-0048',
    verificationToken: 'verif-doc-2026-0048',
    templateId: 'tpl-1',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-1',
    studentName: 'Aminata Diallo-Démo',
    studentInitials: 'AD',
    studentMatricule: 'DEMO-2026-001',
    guardianName: 'Mamadou Diallo-Démo',
    academicYearLabel: '2026–2027',
    className: 'Terminale S2',
    title: 'Certificat de scolarité — 2026–2027',
    renderedBody: 'La Direction certifie la scolarité régulière de Aminata Diallo-Démo.',
    renderedFooter: 'Fait à Dakar.',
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
    id: 'doc-2',
    documentNumber: 'DOC-2026-0047',
    verificationToken: 'verif-doc-2026-0047',
    templateId: 'tpl-2',
    templateCode: 'CONVOC-FR',
    documentType: 'SUMMONS',
    status: 'ISSUED',
    validityStatus: 'VALID',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-2',
    studentName: 'Cheikh Tidiane Ndiaye-Démo',
    studentInitials: 'CN',
    studentMatricule: 'DEMO-2026-002',
    guardianName: 'Awa Ndiaye-Démo',
    academicYearLabel: '2026–2027',
    className: '3ème A',
    title: 'Convocation — Entretien pédagogique',
    renderedBody: 'Convocation des parents pour suivi des absences.',
    renderedFooter: 'Direction.',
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
    id: 'doc-3',
    documentNumber: 'DOC-2026-0043',
    verificationToken: 'verif-doc-2026-0043',
    templateId: 'tpl-1',
    templateCode: 'CERT-SCOL-FR',
    documentType: 'SCHOOLING_CERTIFICATE',
    status: 'REVOKED',
    validityStatus: 'REVOKED',
    originalDocumentId: null,
    editionNumber: 1,
    duplicate: false,
    reissueReason: null,
    studentId: 'stu-3',
    studentName: 'Moussa Diop-Démo',
    studentInitials: 'MD',
    studentMatricule: 'DEMO-2026-006',
    guardianName: 'Sokhna Diop-Démo',
    academicYearLabel: '2026–2027',
    className: 'Seconde S',
    title: 'Certificat de scolarité — 2026–2027',
    renderedBody: 'Certificat révoqué suite à correction de classe.',
    renderedFooter: 'Fait à Dakar.',
    fileName: 'DOC-2026-0043.pdf',
    fileSizeBytes: 41000,
    contentSha256: '19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7',
    feeAmountXof: 1000,
    issuedAtUtc: '2026-11-18T11:00:00Z',
    validUntilUtc: '2027-05-17T11:00:00Z',
    revokedAtUtc: '2026-11-18T16:25:00Z',
    revocationReason: 'Erreur de classe corrigée',
  },
];

const SAMPLE_STUDENTS_PAGE: StudentsPageResult = {
  content: [
    {
      id: 'stu-1',
      matricule: 'DEMO-2026-001',
      firstName: 'Aminata',
      lastName: 'Diallo-Démo',
      fullName: 'Aminata Diallo-Démo',
      initials: 'AD',
      gender: 'FEMALE',
      birthDate: '2009-04-12',
      admissionDate: '2026-09-01',
      className: 'Terminale S2',
      guardianName: 'Mamadou Diallo-Démo',
      guardianPhone: '+221771234567',
      email: null,
      address: 'Plateau, Dakar',
      status: 'ACTIVE',
      statusReason: null,
      balanceFcfa: 0,
      financialStatus: 'UP_TO_DATE',
      createdAt: '2026-09-01T08:00:00Z',
    },
    {
      id: 'stu-2',
      matricule: 'DEMO-2026-002',
      firstName: 'Cheikh Tidiane',
      lastName: 'Ndiaye-Démo',
      fullName: 'Cheikh Tidiane Ndiaye-Démo',
      initials: 'CN',
      gender: 'MALE',
      birthDate: '2011-08-22',
      admissionDate: '2026-09-01',
      className: '3ème A',
      guardianName: 'Awa Ndiaye-Démo',
      guardianPhone: '+221772345678',
      email: null,
      address: 'Almadies, Dakar',
      status: 'ACTIVE',
      statusReason: null,
      balanceFcfa: 45000,
      financialStatus: 'PARTIAL',
      createdAt: '2026-09-01T08:00:00Z',
    },
  ],
  page: 0,
  size: 50,
  totalElements: 2,
  totalPages: 1,
  first: true,
  last: true,
  availableClasses: ['Terminale S2', '3ème A'],
};

function buildPageResult(
  items: readonly OfficialDocumentRecord[],
  page = 0,
  size = 8,
  totalElements = items.length,
  totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / size)
): DocumentsPageResult {
  return {
    content: items,
    page,
    size,
    totalElements,
    totalPages,
    first: page === 0,
    last: totalPages === 0 || page >= totalPages - 1,
    kpis: SAMPLE_KPIS,
    templates: SAMPLE_TEMPLATES,
  };
}

interface DocumentsApiStub {
  listDocuments: ReturnType<
    typeof vi.fn<(query: DocumentsListQuery) => Observable<DocumentsPageResult>>
  >;
  issueDocument: ReturnType<
    typeof vi.fn<(input: IssueDocumentInput) => Observable<OfficialDocumentRecord>>
  >;
  downloadDocument: ReturnType<
    typeof vi.fn<(documentId: string, fallbackFileName?: string) => Observable<DocumentDownloadResult>>
  >;
  reissueDocument: ReturnType<
    typeof vi.fn<(documentId: string, input: ReissueDocumentInput) => Observable<OfficialDocumentRecord>>
  >;
  revokeDocument: ReturnType<
    typeof vi.fn<(documentId: string, input: RevokeDocumentInput) => Observable<OfficialDocumentRecord>>
  >;
  verifyDocument: ReturnType<
    typeof vi.fn<(token: string) => Observable<DocumentVerificationResult>>
  >;
}

describe('DocumentsPageComponent', () => {
  function createApiStub(overrides?: Partial<{
    listDocuments: (query: DocumentsListQuery) => Observable<DocumentsPageResult>;
    issueDocument: (input: IssueDocumentInput) => Observable<OfficialDocumentRecord>;
    downloadDocument: (
      documentId: string,
      fallbackFileName?: string
    ) => Observable<DocumentDownloadResult>;
    reissueDocument: (
      documentId: string,
      input: ReissueDocumentInput
    ) => Observable<OfficialDocumentRecord>;
    revokeDocument: (
      documentId: string,
      input: RevokeDocumentInput
    ) => Observable<OfficialDocumentRecord>;
    verifyDocument: (token: string) => Observable<DocumentVerificationResult>;
  }>): DocumentsApiStub {
    return {
      listDocuments: vi.fn(
        overrides?.listDocuments ?? (() => of(buildPageResult(SAMPLE_DOCUMENTS, 0, 8, 14, 2)))
      ),
      issueDocument: vi.fn(
        overrides?.issueDocument ??
          ((input: IssueDocumentInput) =>
            of<OfficialDocumentRecord>({
              ...SAMPLE_DOCUMENTS[0],
              id: 'doc-created-01',
              documentNumber: 'DOC-2026-0049',
              verificationToken: 'verif-doc-2026-0049',
              documentType: input.documentType,
              studentId: input.studentId,
            }))
      ),
      downloadDocument: vi.fn(
        overrides?.downloadDocument ??
          (() =>
            of<DocumentDownloadResult>({
              blob: new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }),
              fileName: 'DOC-2026-0048.pdf',
              documentNumber: 'DOC-2026-0048',
              contentSha256: SAMPLE_DOCUMENTS[0].contentSha256,
            }))
      ),
      reissueDocument: vi.fn(
        overrides?.reissueDocument ??
          ((_id, input) =>
            of<OfficialDocumentRecord>({
              ...SAMPLE_DOCUMENTS[0],
              id: 'doc-dup-02',
              documentNumber: 'DOC-2026-0050',
              duplicate: true,
              editionNumber: 2,
              reissueReason: input.reason,
            }))
      ),
      revokeDocument: vi.fn(
        overrides?.revokeDocument ??
          ((_id, input) =>
            of<OfficialDocumentRecord>({
              ...SAMPLE_DOCUMENTS[0],
              status: 'REVOKED',
              validityStatus: 'REVOKED',
              revokedAtUtc: '2026-11-26T12:00:00Z',
              revocationReason: input.reason,
            }))
      ),
      verifyDocument: vi.fn(
        overrides?.verifyDocument ??
          (() =>
            of<DocumentVerificationResult>({
              documentId: 'doc-1',
              documentNumber: 'DOC-2026-0048',
              documentType: 'SCHOOLING_CERTIFICATE',
              status: 'ISSUED',
              validityStatus: 'VALID',
              authentic: true,
              integrityVerified: true,
              duplicate: false,
              editionNumber: 1,
              originalDocumentNumber: null,
              reissueReason: null,
              schoolCode: 'LYC-DKR',
              schoolName: 'Groupe Scolaire Démo',
              studentFullName: 'Aminata Diallo-Démo',
              studentMatricule: 'DEMO-2026-001',
              academicYearCode: '2026–2027',
              title: 'Certificat de scolarité — 2026–2027',
              contentSha256: SAMPLE_DOCUMENTS[0].contentSha256,
              issuedAtUtc: '2026-11-26T10:15:00Z',
              validUntilUtc: '2027-05-25T10:15:00Z',
              revokedAtUtc: null,
              revocationReason: null,
            }))
      ),
    };
  }

  async function setup(options?: {
    api?: DocumentsApiStub;
    initialQueryParams?: Record<string, string>;
    isOnline?: boolean;
  }) {
    const api = options?.api ?? createApiStub();
    const initialMap = convertToParamMap(options?.initialQueryParams ?? {});
    const queryParamMap$ = new BehaviorSubject(initialMap);

    const activatedRouteStub = {
      snapshot: { queryParamMap: initialMap },
      queryParamMap: queryParamMap$.asObservable(),
    };

    const isOnline = options?.isOnline ?? true;

    await TestBed.configureTestingModule({
      imports: [DocumentsPageComponent],
      providers: [
        provideRouter([]),
        { provide: DocumentsApiService, useValue: api },
        {
          provide: StudentsApiService,
          useValue: { list: vi.fn(() => of(SAMPLE_STUDENTS_PAGE)) },
        },
        { provide: ActivatedRoute, useValue: activatedRouteStub },
        {
          provide: NetworkStatusService,
          useValue: { isOnline: () => isOnline },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(DocumentsPageComponent);
    const toastService = TestBed.inject(ToastService);

    return { fixture, api, router, navigateSpy, toastService, queryParamMap$ };
  }

  afterEach(() => {
    vi.useRealTimers();
    TestBed.inject(ToastService).clear();
  });

  it('uses standalone component with ChangeDetectionStrategy.OnPush', () => {
    const mirror = reflectComponentType(DocumentsPageComponent);
    expect(mirror?.isStandalone).toBe(true);
    const cmpDef = (DocumentsPageComponent as unknown as { ɵcmp?: { onPush?: boolean } }).ɵcmp;
    expect(cmpDef?.onPush).toBe(true);
    expect(ChangeDetectionStrategy.OnPush).toBeDefined();
  });

  it('renders header with strictly 1 btn-primary, 4 KPI StatCards in neutral ink, soft badges, and Lucide 1.75 icons', async () => {
    const { fixture } = await setup();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Documents & Convocations');
    expect(el.textContent).toContain('14 documents émis');

    const primaryButtons = el.querySelectorAll('.btn-primary');
    expect(primaryButtons.length).toBe(1);
    expect(primaryButtons[0]?.textContent).toContain('Émettre un document');

    const verifyBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Vérifier un document')
    );
    expect(verifyBtn?.classList.contains('btn-outline')).toBe(true);

    // 4 KPI cards
    const kpiCards = el.querySelectorAll('app-stat-card');
    expect(kpiCards.length).toBe(4);
    expect(el.textContent).toContain('Documents émis');
    expect(el.textContent).toContain('Certificats de scolarité');
    expect(el.textContent).toContain('Convocations');
    expect(el.textContent).toContain('Documents révoqués');

    // No solid daisyUI badges
    expect(el.querySelector('.badge-success')).toBeNull();
    expect(el.querySelector('.badge-warning')).toBeNull();
    expect(el.querySelector('.badge-error')).toBeNull();
    expect(el.querySelector('.badge-info')).toBeNull();

    // Desktop table columns & rows
    const rows = el.querySelectorAll('table tbody tr');
    expect(rows.length).toBe(3);
    expect(rows[0]?.textContent).toContain('DOC-2026-0048');
    expect(rows[0]?.textContent).toContain('Aminata Diallo-Démo');
    expect(rows[0]?.textContent).toContain('Certificat de scolarité');
    expect(rows[0]?.textContent).toContain('Valide');
    expect(rows[0]?.querySelector('td:last-child')?.classList.contains('text-right')).toBe(true);
    expect(rows[0]?.querySelector('td:last-child')?.textContent).toContain('Télécharger');
    expect(rows[0]?.querySelector('td:last-child')?.textContent).toContain('Détail / Carte');

    // Every Lucide SVG uses stroke-width="1.75" and shrink-0
    const lucideIcons = Array.from(el.querySelectorAll<SVGSVGElement>('svg.lucide'));
    expect(lucideIcons.length).toBeGreaterThan(0);
    for (const icon of lucideIcons) {
      expect(icon.getAttribute('stroke-width')).toBe('1.75');
      expect(icon.classList.contains('shrink-0')).toBe(true);
    }
  });

  it('hydrates and syncs URL queryParams (q debounced 300ms, type, status, page) and supports reset + pagination', async () => {
    vi.useFakeTimers();
    const { fixture, api, navigateSpy } = await setup({
      initialQueryParams: {
        q: 'DOC-2026',
        type: 'SUMMONS',
        status: 'VALID',
        page: '2',
      },
    });
    fixture.detectChanges();

    expect(api.listDocuments).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'DOC-2026',
        typeFilter: 'SUMMONS',
        statusFilter: 'VALID',
        page: 1,
        size: 8,
      })
    );

    const el = fixture.nativeElement as HTMLElement;
    const searchInput = el.querySelector<HTMLInputElement>('#documents-search-input');
    expect(searchInput?.value).toBe('DOC-2026');

    const resetBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Réinitialiser')
    );
    expect(resetBtn).not.toBeUndefined();
    resetBtn?.click();
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { q: null, type: null, status: null, page: null },
        replaceUrl: true,
      })
    );

    if (searchInput) {
      searchInput.value = 'Diallo';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
    vi.advanceTimersByTime(299);
    expect(api.listDocuments).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(api.listDocuments).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'Diallo', page: 0 })
    );
    expect(navigateSpy).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ q: 'Diallo', page: null }),
      })
    );

    const nextBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Suivant')
    );
    expect(nextBtn?.disabled).toBe(false);
    nextBtn?.click();
    fixture.detectChanges();

    expect(api.listDocuments).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
    expect(navigateSpy).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ page: '2' }),
      })
    );
  });

  it('displays skeleton loaders while request is pending', async () => {
    const pending$ = new Subject<DocumentsPageResult>();
    const api = createApiStub({ listDocuments: () => pending$.asObservable() });
    const { fixture } = await setup({ api });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-skeleton-loader').length).toBeGreaterThanOrEqual(2);
    expect(el.querySelector('table')).toBeNull();

    pending$.complete();
  });

  it('displays initial empty state when no documents exist and no filters are active', async () => {
    const api = createApiStub({
      listDocuments: () => of(buildPageResult([], 0, 8, 0, 0)),
    });
    const { fixture } = await setup({ api });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-empty-state')).not.toBeNull();
    expect(el.textContent).toContain('Aucun document officiel émis');
  });

  it('displays filtered empty state and resets filters on click', async () => {
    const api = createApiStub({
      listDocuments: (query) =>
        query.statusFilter === 'REVOKED'
          ? of(buildPageResult([], 0, 8, 0, 0))
          : of(buildPageResult(SAMPLE_DOCUMENTS, 0, 8, 3, 1)),
    });
    const { fixture } = await setup({
      api,
      initialQueryParams: { status: 'REVOKED' },
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Aucun document ne correspond à vos critères');
    const resetBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'Réinitialiser les filtres'
    );
    resetBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('app-empty-state')).toBeNull();
    expect(el.textContent).toContain('Aminata Diallo-Démo');
  });

  it('displays RFC 9457 error state with copyable requestId and retries on click', async () => {
    let attempts = 0;
    const api = createApiStub({
      listDocuments: () => {
        attempts += 1;
        if (attempts === 1) {
          return throwError(
            () =>
              new ProblemDetailError({
                type: 'urn:ecole:problem:service-unavailable',
                title: 'Registre documentaire indisponible',
                status: 503,
                detail: 'Impossible de charger les documents officiels.',
                requestId: 'req-doc-retry-503',
              })
          );
        }
        return of(buildPageResult(SAMPLE_DOCUMENTS, 0, 8, 3, 1));
      },
    });

    const { fixture } = await setup({ api });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-error-state')).not.toBeNull();
    expect(el.textContent).toContain('req-doc-retry-503');

    const retryBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Réessayer')
    );
    retryBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(attempts).toBe(2);
    expect(el.querySelector('app-error-state')).toBeNull();
    expect(el.textContent).toContain('DOC-2026-0048');
  });

  it('shows offline banner when network is offline', async () => {
    const { fixture } = await setup({ isOnline: false });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Mode hors-ligne détecté');
  });

  it('validates conditional SUMMONS fields in Issue drawer, preserves input on RFC 9457 error, and succeeds with toast', async () => {
    let attempts = 0;
    const api = createApiStub({
      issueDocument: (input) => {
        attempts += 1;
        if (attempts === 1) {
          return throwError(
            () =>
              new ProblemDetailError({
                type: 'urn:ecole:problem:schooldocs-conflict',
                title: 'Émission impossible',
                status: 409,
                detail: 'Un conflit temporaire empêche cette émission.',
                requestId: 'req-issue-409',
              })
          );
        }
        return of<OfficialDocumentRecord>({
          ...SAMPLE_DOCUMENTS[1],
          id: 'doc-summons-new',
          documentNumber: 'DOC-2026-0051',
          documentType: input.documentType,
        });
      },
    });

    const { fixture, toastService } = await setup({ api });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.btn-primary')?.click();
    fixture.detectChanges();

    const typeSelect = el.querySelector<HTMLSelectElement>('#issue-type-select');
    const form = el.querySelector<HTMLFormElement>('#issue-document-form');
    expect(typeSelect).not.toBeNull();
    expect(form).not.toBeNull();

    if (typeSelect && form) {
      typeSelect.value = 'SUMMONS';
      typeSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();

      const reasonInput = el.querySelector<HTMLInputElement>('#issue-summons-reason');
      const dateInput = el.querySelector<HTMLInputElement>('#issue-summons-datetime');
      expect(reasonInput).not.toBeNull();
      expect(dateInput).not.toBeNull();

      // Submitting empty summons fails validation
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(api.issueDocument).not.toHaveBeenCalled();
      expect(el.textContent).toContain('Le motif de la convocation est obligatoire.');

      // Fill valid summons fields -> first call fails RFC 9457 -> input preserved
      if (reasonInput && dateInput) {
        reasonInput.value = 'Point sur les absences du trimestre';
        reasonInput.dispatchEvent(new Event('input'));
        dateInput.value = '2026-12-04T09:30';
        dateInput.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        form.dispatchEvent(new Event('submit'));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(api.issueDocument).toHaveBeenCalledTimes(1);
        expect(el.querySelector('app-drawer app-error-state')).not.toBeNull();
        expect(el.textContent).toContain('req-issue-409');
        expect(reasonInput.value).toBe('Point sur les absences du trimestre');
        expect(dateInput.value).toBe('2026-12-04T09:30');

        // Retry succeeds -> closes drawer & shows toast
        form.dispatchEvent(new Event('submit'));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(api.issueDocument).toHaveBeenCalledTimes(2);
        expect(el.querySelector('app-drawer [role="dialog"]')).toBeNull();
        expect(toastService.toasts().length).toBe(1);
        expect(toastService.toasts()[0]?.message).toContain('DOC-2026-0051');
      }
    }
  });

  it('opens Detail / Carte drawer with printable Student ID Card, supports PDF download, duplicate reissue, and confirmed revocation', async () => {
    const { fixture, api, toastService } = await setup();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const detailBtn = Array.from(
      el.querySelectorAll<HTMLButtonElement>('table tbody tr:first-child td:last-child button')
    ).find((b) => b.textContent?.includes('Détail / Carte'));
    expect(detailBtn).not.toBeUndefined();
    detailBtn?.click();
    fixture.detectChanges();

    // Printable Student ID Card is visible with school, name, matricule, class, and SVG code
    const idCard = el.querySelector('[data-testid="student-id-card"]');
    expect(idCard).not.toBeNull();
    expect(idCard?.textContent).toContain("Carte d'identité scolaire");
    expect(idCard?.textContent).toContain('Aminata Diallo-Démo');
    expect(idCard?.textContent).toContain('DEMO-2026-001');
    expect(idCard?.textContent).toContain('Terminale S2');
    expect(idCard?.querySelectorAll('svg rect').length).toBeGreaterThan(10);

    // Download PDF from drawer footer
    const downloadBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('app-drawer button')).find(
      (b) => b.textContent?.includes('Télécharger le PDF')
    );
    downloadBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(api.downloadDocument).toHaveBeenCalledWith('doc-1', 'DOC-2026-0048.pdf');

    // Reissue duplicate
    const reissueToggle = Array.from(
      el.querySelectorAll<HTMLButtonElement>('app-drawer button')
    ).find((b) => b.textContent?.includes('Émettre un duplicata'));
    reissueToggle?.click();
    fixture.detectChanges();

    const reissueInput = el.querySelector<HTMLInputElement>('#reissue-reason-input');
    expect(reissueInput).not.toBeNull();
    if (reissueInput) {
      reissueInput.value = 'Exemplaire original égaré par le tuteur';
      reissueInput.dispatchEvent(new Event('input'));
      reissueInput.closest('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }
    expect(api.reissueDocument).toHaveBeenCalledWith('doc-1', {
      reason: 'Exemplaire original égaré par le tuteur',
    });

    // Revoke with ConfirmDialogComponent confirmation
    const revokeToggle = Array.from(
      el.querySelectorAll<HTMLButtonElement>('app-drawer button')
    ).find((b) => b.textContent?.trim() === 'Révoquer');
    revokeToggle?.click();
    fixture.detectChanges();

    const revokeInput = el.querySelector<HTMLInputElement>('#revoke-reason-input');
    expect(revokeInput).not.toBeNull();
    if (revokeInput) {
      revokeInput.value = 'Document annulé suite à erreur administrative';
      revokeInput.dispatchEvent(new Event('input'));
      revokeInput.closest('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    }

    // Confirm dialog must be open before calling API
    expect(api.revokeDocument).not.toHaveBeenCalled();
    const confirmDialog = el.querySelector('app-confirm-dialog [role="dialog"]');
    expect(confirmDialog).not.toBeNull();
    expect(confirmDialog?.textContent).toContain('Révoquer ce document officiel ?');

    const confirmRevokeBtn = Array.from(
      confirmDialog?.querySelectorAll<HTMLButtonElement>('button') ?? []
    ).find((b) => b.textContent?.includes('Confirmer la révocation'));
    confirmRevokeBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.revokeDocument).toHaveBeenCalledWith('doc-dup-02', {
      reason: 'Document annulé suite à erreur administrative',
    });
    expect(toastService.toasts().some((t) => t.title === 'Document révoqué')).toBe(true);
  });

  it('verifies document authenticity in Verify drawer (Valide, Révoqué, Introuvable)', async () => {
    const api = createApiStub({
      verifyDocument: (token) => {
        if (token === 'tok-revoked') {
          return of<DocumentVerificationResult>({
            documentId: 'doc-3',
            documentNumber: 'DOC-2026-0043',
            documentType: 'SCHOOLING_CERTIFICATE',
            status: 'REVOKED',
            validityStatus: 'REVOKED',
            authentic: false,
            integrityVerified: true,
            duplicate: false,
            editionNumber: 1,
            originalDocumentNumber: null,
            reissueReason: null,
            schoolCode: 'LYC-DKR',
            schoolName: 'Groupe Scolaire Démo',
            studentFullName: 'Moussa Diop-Démo',
            studentMatricule: 'DEMO-2026-006',
            academicYearCode: '2026–2027',
            title: 'Certificat de scolarité',
            contentSha256: SAMPLE_DOCUMENTS[2].contentSha256,
            issuedAtUtc: '2026-11-18T11:00:00Z',
            validUntilUtc: null,
            revokedAtUtc: '2026-11-18T16:25:00Z',
            revocationReason: 'Erreur de classe corrigée',
          });
        }
        if (token === 'tok-missing') {
          return throwError(
            () =>
              new ProblemDetailError({
                type: 'urn:ecole:problem:document-not-found',
                title: 'Document introuvable',
                status: 404,
                detail: 'Aucun document officiel ne correspond à ce jeton.',
                requestId: 'req-verify-404',
              })
          );
        }
        return of<DocumentVerificationResult>({
          documentId: 'doc-1',
          documentNumber: 'DOC-2026-0048',
          documentType: 'SCHOOLING_CERTIFICATE',
          status: 'ISSUED',
          validityStatus: 'VALID',
          authentic: true,
          integrityVerified: true,
          duplicate: false,
          editionNumber: 1,
          originalDocumentNumber: null,
          reissueReason: null,
          schoolCode: 'LYC-DKR',
          schoolName: 'Groupe Scolaire Démo',
          studentFullName: 'Aminata Diallo-Démo',
          studentMatricule: 'DEMO-2026-001',
          academicYearCode: '2026–2027',
          title: 'Certificat de scolarité',
          contentSha256: SAMPLE_DOCUMENTS[0].contentSha256,
          issuedAtUtc: '2026-11-26T10:15:00Z',
          validUntilUtc: null,
          revokedAtUtc: null,
          revocationReason: null,
        });
      },
    });

    const { fixture } = await setup({ api });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const verifyOpenBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Vérifier un document')
    );
    verifyOpenBtn?.click();
    fixture.detectChanges();

    const tokenInput = el.querySelector<HTMLInputElement>('#verify-token-input');
    const form = el.querySelector<HTMLFormElement>('#verify-document-form');
    expect(tokenInput).not.toBeNull();
    expect(form).not.toBeNull();

    if (tokenInput && form) {
      // 1) Valide
      tokenInput.value = 'verif-doc-2026-0048';
      tokenInput.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="verification-result-card"]')?.textContent).toContain(
        'Document authentique et valide'
      );

      // 2) Révoqué
      tokenInput.value = 'tok-revoked';
      tokenInput.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="verification-result-card"]')?.textContent).toContain(
        'Document révoqué — non valide'
      );
      expect(el.textContent).toContain('Erreur de classe corrigée');

      // 3) Introuvable
      tokenInput.value = 'tok-missing';
      tokenInput.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="verification-not-found"]')?.textContent).toContain(
        'Introuvable'
      );
    }
  });
});
