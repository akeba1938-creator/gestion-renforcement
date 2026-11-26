import { Clipboard } from '@angular/cdk/clipboard';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import {
  LucideAward,
  LucideCalendar,
  LucideCheck,
  LucideChevronLeft,
  LucideChevronRight,
  LucideCircleAlert,
  LucideCircleCheck,
  LucideCopy,
  LucideDownload,
  LucideFileText,
  LucidePlus,
  LucidePrinter,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideSearch,
  LucideShieldCheck,
  LucideWifiOff,
  LucideX,
} from '@lucide/angular';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, skip, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  ProblemDetail,
  extractFieldErrors,
  parseProblemDetail,
} from '../../core/models/problem-detail.model';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DrawerComponent } from '../../shared/components/drawer/drawer';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card';
import { BadgeTone, StatusBadgeComponent } from '../../shared/components/status-badge/status-badge';
import { ToastService } from '../../shared/components/toast/toast.service';
import { DakarDatePipe } from '../../shared/pipes/dakar-date.pipe';
import { StudentsApiService } from '../students/data-access/students-api.service';
import { DocumentsApiService } from './data-access/documents-api.service';
import {
  BackendDocumentType,
  DOCUMENT_TYPE_LABELS,
  DocumentStatusFilter,
  DocumentStudentOption,
  DocumentTemplateDto,
  DocumentTypeFilter,
  DocumentVerificationResult,
  DocumentsKpiSummary,
  DocumentsListQuery,
  DocumentsPageResult,
  OfficialDocumentRecord,
  VerificationMatrixCell,
  buildVerificationMatrix,
} from './models/documents.model';

export type DocumentsDrawerMode = 'issue' | 'detail' | 'verify' | null;

interface TypeFilterOption {
  readonly value: DocumentTypeFilter;
  readonly label: string;
}

interface StatusFilterOption {
  readonly value: DocumentStatusFilter;
  readonly label: string;
}

interface IssueDocumentTypeOption {
  readonly value: BackendDocumentType;
  readonly label: string;
}

interface UrlFilterState {
  readonly search: string;
  readonly typeFilter: DocumentTypeFilter;
  readonly statusFilter: DocumentStatusFilter;
  readonly page: number;
}

const DEFAULT_PAGE_SIZE = 8;
const SEARCH_DEBOUNCE_MS = 300;

const TYPE_FILTER_OPTIONS: readonly TypeFilterOption[] = [
  { value: 'ALL', label: 'Tous les types' },
  { value: 'SCHOOLING_CERTIFICATE', label: 'Certificat de scolarité' },
  { value: 'ATTESTATION', label: 'Attestation' },
  { value: 'SUMMONS', label: 'Convocation' },
  { value: 'CUSTOM_ADMINISTRATIVE', label: 'Autre' },
];

const STATUS_FILTER_OPTIONS: readonly StatusFilterOption[] = [
  { value: 'ALL', label: 'Tous les statuts' },
  { value: 'VALID', label: 'Valide' },
  { value: 'REVOKED', label: 'Révoqué' },
  { value: 'DUPLICATE', label: 'Duplicata' },
];

const ISSUE_DOCUMENT_TYPE_OPTIONS: readonly IssueDocumentTypeOption[] = [
  { value: 'SCHOOLING_CERTIFICATE', label: 'Certificat de scolarité' },
  { value: 'SUMMONS', label: 'Convocation' },
  { value: 'ENROLLMENT_ATTESTATION', label: "Attestation d'inscription" },
  { value: 'ATTENDANCE_ATTESTATION', label: "Attestation d'assiduité" },
  { value: 'SUCCESS_ATTESTATION', label: 'Attestation de réussite' },
  { value: 'CUSTOM_ADMINISTRATIVE', label: 'Document administratif (Autre)' },
];

const INTEGER_FORMATTER = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

function formatCount(value: number): string {
  return INTEGER_FORMATTER.format(Math.max(0, Math.trunc(value))).replace(/\u202F/g, '\u00A0');
}

function parseTypeFilter(raw: string | null): DocumentTypeFilter {
  if (
    raw === 'SCHOOLING_CERTIFICATE' ||
    raw === 'ATTESTATION' ||
    raw === 'SUMMONS' ||
    raw === 'CUSTOM_ADMINISTRATIVE'
  ) {
    return raw;
  }
  return 'ALL';
}

function parseStatusFilter(raw: string | null): DocumentStatusFilter {
  if (raw === 'VALID' || raw === 'REVOKED' || raw === 'DUPLICATE') {
    return raw;
  }
  return 'ALL';
}

function parseZeroBasedPage(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 0;
  }
  return parsed - 1;
}

@Component({
  selector: 'app-documents-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    SkeletonLoaderComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    DrawerComponent,
    ConfirmDialogComponent,
    DakarDatePipe,
    LucideAward,
    LucideCalendar,
    LucideCheck,
    LucideChevronLeft,
    LucideChevronRight,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideCopy,
    LucideDownload,
    LucideFileText,
    LucidePlus,
    LucidePrinter,
    LucideRefreshCw,
    LucideRotateCcw,
    LucideSearch,
    LucideShieldCheck,
    LucideWifiOff,
    LucideX,
  ],
  templateUrl: './documents-page.html',
  styleUrl: './documents-page.css',
})
export class DocumentsPageComponent implements OnInit {
  private readonly documentsApi = inject(DocumentsApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly clipboard = inject(Clipboard);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  protected readonly networkStatus = inject(NetworkStatusService);

  private readonly loadTrigger$ = new Subject<DocumentsListQuery>();
  private copyTokenTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly typeFilterOptions = TYPE_FILTER_OPTIONS;
  protected readonly statusFilterOptions = STATUS_FILTER_OPTIONS;
  protected readonly issueTypeOptions = ISSUE_DOCUMENT_TYPE_OPTIONS;
  protected readonly pageSize = DEFAULT_PAGE_SIZE;

  protected readonly searchControl = new FormControl<string>('', { nonNullable: true });

  protected readonly searchQuery = signal<string>('');
  protected readonly selectedType = signal<DocumentTypeFilter>('ALL');
  protected readonly selectedStatus = signal<DocumentStatusFilter>('ALL');
  protected readonly currentPage = signal<number>(0);

  protected readonly pageResult = signal<DocumentsPageResult | null>(null);
  protected readonly students = signal<readonly DocumentStudentOption[]>([]);
  protected readonly loading = signal<boolean>(true);
  protected readonly errorProblem = signal<ProblemDetail | null>(null);
  protected readonly downloadingId = signal<string | null>(null);

  protected readonly drawerMode = signal<DocumentsDrawerMode>(null);
  protected readonly selectedDocument = signal<OfficialDocumentRecord | null>(null);
  protected readonly submitting = signal<boolean>(false);
  protected readonly issueErrorProblem = signal<ProblemDetail | null>(null);

  protected readonly reissuePanelOpen = signal<boolean>(false);
  protected readonly reissuing = signal<boolean>(false);
  protected readonly detailErrorProblem = signal<ProblemDetail | null>(null);

  protected readonly revokePanelOpen = signal<boolean>(false);
  protected readonly revokeConfirmOpen = signal<boolean>(false);
  protected readonly revoking = signal<boolean>(false);

  protected readonly verifying = signal<boolean>(false);
  protected readonly verificationResult = signal<DocumentVerificationResult | null>(null);
  protected readonly verificationNotFound = signal<boolean>(false);
  protected readonly verificationErrorProblem = signal<ProblemDetail | null>(null);

  protected readonly tokenCopied = signal<boolean>(false);

  protected readonly issueForm = this.formBuilder.nonNullable.group({
    studentId: ['', [Validators.required]],
    documentType: ['SCHOOLING_CERTIFICATE' as BackendDocumentType, [Validators.required]],
    templateId: [''],
    summonsReason: ['', [Validators.maxLength(300)]],
    summonsDateTimeDakar: [''],
    note: ['', [Validators.maxLength(500)]],
  });

  protected readonly reissueForm = this.formBuilder.nonNullable.group({
    reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
  });

  protected readonly revokeForm = this.formBuilder.nonNullable.group({
    reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
  });

  protected readonly verifyForm = this.formBuilder.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(200)]],
  });

  protected readonly selectedIssueType = signal<BackendDocumentType>('SCHOOLING_CERTIFICATE');

  protected readonly documents = computed<readonly OfficialDocumentRecord[]>(
    () => this.pageResult()?.content ?? []
  );

  protected readonly kpis = computed<DocumentsKpiSummary | null>(
    () => this.pageResult()?.kpis ?? null
  );

  protected readonly templates = computed<readonly DocumentTemplateDto[]>(
    () => this.pageResult()?.templates ?? []
  );

  protected readonly matchingTemplatesForIssue = computed<readonly DocumentTemplateDto[]>(() => {
    const type = this.selectedIssueType();
    return this.templates().filter((tpl) => tpl.active && tpl.documentType === type);
  });

  protected readonly studentOptions = computed<readonly DocumentStudentOption[]>(() => {
    const fetched = this.students();
    if (fetched.length > 0) {
      return fetched;
    }
    const seen = new Map<string, DocumentStudentOption>();
    for (const doc of this.documents()) {
      if (!seen.has(doc.studentId)) {
        seen.set(doc.studentId, {
          id: doc.studentId,
          fullName: doc.studentName,
          matricule: doc.studentMatricule,
          className: doc.className,
          guardianName: doc.guardianName,
        });
      }
    }
    return Array.from(seen.values());
  });

  protected readonly totalElements = computed<number>(() => this.pageResult()?.totalElements ?? 0);

  protected readonly totalPages = computed<number>(() => {
    const result = this.pageResult();
    if (!result) {
      return 0;
    }
    return result.totalPages > 0 ? result.totalPages : result.content.length > 0 ? 1 : 0;
  });

  protected readonly isFirstPage = computed<boolean>(
    () => this.pageResult()?.first ?? this.currentPage() <= 0
  );

  protected readonly isLastPage = computed<boolean>(() => {
    const result = this.pageResult();
    if (!result) {
      return true;
    }
    return result.last || this.currentPage() >= Math.max(0, result.totalPages - 1);
  });

  protected readonly hasActiveFilters = computed<boolean>(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.selectedType() !== 'ALL' ||
      this.selectedStatus() !== 'ALL'
  );

  protected readonly headerSubtitle = computed<string>(() => {
    if (this.loading() && !this.pageResult()) {
      return 'Chargement du registre des documents officiels…';
    }
    const total = this.kpis()?.totalDocuments ?? this.totalElements();
    if (total === 0) {
      return this.hasActiveFilters()
        ? '0 document correspondant aux filtres'
        : 'Aucun document officiel émis';
    }
    const noun = total > 1 ? 'documents émis' : 'document émis';
    return `${formatCount(total)} ${noun}`;
  });

  protected readonly totalIssuedValue = computed<string>(() =>
    formatCount(this.kpis()?.totalDocuments ?? 0)
  );

  protected readonly certificatesValue = computed<string>(() =>
    formatCount(this.kpis()?.schoolingCertificates ?? 0)
  );

  protected readonly summonsValue = computed<string>(() =>
    formatCount(this.kpis()?.summonsCount ?? 0)
  );

  protected readonly revokedValue = computed<string>(() =>
    formatCount(this.kpis()?.revokedDocuments ?? 0)
  );

  protected readonly validTrendLabel = computed<string>(() => {
    const count = this.kpis()?.validDocuments ?? 0;
    return count > 1 ? `${formatCount(count)} valides` : `${formatCount(count)} valide`;
  });

  protected readonly duplicatesTrendLabel = computed<string>(() => {
    const count = this.kpis()?.duplicateDocuments ?? 0;
    return count > 1 ? `${formatCount(count)} duplicatas` : `${formatCount(count)} duplicata`;
  });

  protected readonly paginationRangeLabel = computed<string>(() => {
    const result = this.pageResult();
    if (!result || result.totalElements === 0 || result.content.length === 0) {
      return '0 résultat';
    }
    const start = result.page * result.size + 1;
    const end = start + result.content.length - 1;
    const noun = result.totalElements > 1 ? 'documents' : 'document';
    return `Affichage de ${formatCount(start)}–${formatCount(end)} sur ${formatCount(result.totalElements)} ${noun}`;
  });

  protected readonly currentPageDisplay = computed<number>(() => this.currentPage() + 1);

  protected readonly drawerOpen = computed<boolean>(() => this.drawerMode() !== null);

  protected readonly drawerTitle = computed<string>(() => {
    const mode = this.drawerMode();
    if (mode === 'issue') {
      return 'Émettre un document officiel';
    }
    if (mode === 'verify') {
      return "Vérifier l'authenticité d'un document";
    }
    const doc = this.selectedDocument();
    return doc ? doc.title : 'Détail du document';
  });

  protected readonly drawerSubtitle = computed<string>(() => {
    const mode = this.drawerMode();
    if (mode === 'issue') {
      return 'Génération sécurisée avec numéro séquentiel et jeton de vérification';
    }
    if (mode === 'verify') {
      return 'Contrôle instantané par jeton opaque ou référence officielle';
    }
    const doc = this.selectedDocument();
    return doc ? `${doc.documentNumber} • ${doc.studentName}` : '';
  });

  protected readonly schoolName = computed<string>(
    () => this.authService.user()?.tenantName ?? 'Groupe Scolaire Démo'
  );

  protected readonly selectedCardMatrix = computed<readonly VerificationMatrixCell[]>(() => {
    const doc = this.selectedDocument();
    if (!doc) {
      return [];
    }
    return buildVerificationMatrix(doc.verificationToken || doc.documentNumber);
  });

  protected readonly issueApiFieldErrors = computed<Readonly<Record<string, string>>>(() =>
    extractFieldErrors(this.issueErrorProblem())
  );

  protected readonly isSummonsSelected = computed<boolean>(
    () => this.selectedIssueType() === 'SUMMONS'
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copyTokenTimer !== null) {
        clearTimeout(this.copyTokenTimer);
      }
    });

    this.loadTrigger$
      .pipe(
        switchMap((query) => {
          this.loading.set(true);
          this.errorProblem.set(null);
          return this.documentsApi.listDocuments(query).pipe(
            catchError((error: unknown) => {
              this.errorProblem.set(parseProblemDetail(error));
              this.loading.set(false);
              return of<DocumentsPageResult | null>(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        if (result !== null) {
          this.pageResult.set(result);
          this.currentPage.set(result.page);
          this.loading.set(false);
        }
      });

    this.searchControl.valueChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((value) => {
        const trimmed = value.trim();
        if (trimmed === this.searchQuery()) {
          return;
        }
        this.applyStateAndSyncUrl({
          search: trimmed,
          typeFilter: this.selectedType(),
          statusFilter: this.selectedStatus(),
          page: 0,
        });
      });

    this.route.queryParamMap
      .pipe(skip(1), takeUntilDestroyed(this.destroyRef))
      .subscribe((paramMap) => {
        const incoming = this.readStateFromParamMap(paramMap);
        if (this.isSameFilterState(incoming)) {
          return;
        }
        this.applyLocalState(incoming);
        this.triggerLoad(incoming);
      });

    this.issueForm.controls.documentType.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((docType) => {
        this.selectedIssueType.set(docType);
        this.updateSummonsValidation(docType);
        const matching = this.templates().filter((t) => t.active && t.documentType === docType);
        this.issueForm.controls.templateId.setValue(matching[0]?.id ?? '', { emitEvent: false });
      });
  }

  ngOnInit(): void {
    const initial = this.readStateFromParamMap(this.route.snapshot.queryParamMap);
    this.applyLocalState(initial);
    this.triggerLoad(initial);
    this.loadStudentsCatalog();
  }

  protected onTypeFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    const typeFilter = parseTypeFilter(select?.value ?? null);
    if (typeFilter === this.selectedType()) {
      return;
    }
    this.applyStateAndSyncUrl({
      search: this.searchQuery(),
      typeFilter,
      statusFilter: this.selectedStatus(),
      page: 0,
    });
  }

  protected onStatusFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    const statusFilter = parseStatusFilter(select?.value ?? null);
    if (statusFilter === this.selectedStatus()) {
      return;
    }
    this.applyStateAndSyncUrl({
      search: this.searchQuery(),
      typeFilter: this.selectedType(),
      statusFilter,
      page: 0,
    });
  }

  protected clearSearch(): void {
    this.searchControl.setValue('', { emitEvent: false });
    if (!this.searchQuery()) {
      return;
    }
    this.applyStateAndSyncUrl({
      search: '',
      typeFilter: this.selectedType(),
      statusFilter: this.selectedStatus(),
      page: 0,
    });
  }

  protected resetFilters(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.applyStateAndSyncUrl({
      search: '',
      typeFilter: 'ALL',
      statusFilter: 'ALL',
      page: 0,
    });
  }

  protected goToPreviousPage(): void {
    if (this.isFirstPage() || this.loading()) {
      return;
    }
    this.applyStateAndSyncUrl({
      search: this.searchQuery(),
      typeFilter: this.selectedType(),
      statusFilter: this.selectedStatus(),
      page: Math.max(0, this.currentPage() - 1),
    });
  }

  protected goToNextPage(): void {
    if (this.isLastPage() || this.loading()) {
      return;
    }
    this.applyStateAndSyncUrl({
      search: this.searchQuery(),
      typeFilter: this.selectedType(),
      statusFilter: this.selectedStatus(),
      page: this.currentPage() + 1,
    });
  }

  protected reload(): void {
    this.triggerLoad({
      search: this.searchQuery(),
      typeFilter: this.selectedType(),
      statusFilter: this.selectedStatus(),
      page: this.currentPage(),
    });
  }

  protected openIssueDrawer(): void {
    this.issueErrorProblem.set(null);
    this.detailErrorProblem.set(null);
    this.verificationErrorProblem.set(null);
    this.selectedDocument.set(null);

    const options = this.studentOptions();
    if (!this.issueForm.controls.studentId.value && options[0]) {
      this.issueForm.controls.studentId.setValue(options[0].id);
    }

    const currentType = this.issueForm.controls.documentType.value;
    this.selectedIssueType.set(currentType);
    this.updateSummonsValidation(currentType);

    if (!this.issueForm.controls.templateId.value) {
      const matching = this.templates().find((t) => t.active && t.documentType === currentType);
      if (matching) {
        this.issueForm.controls.templateId.setValue(matching.id);
      }
    }

    this.drawerMode.set('issue');
  }

  protected openDetailDrawer(doc: OfficialDocumentRecord): void {
    this.selectedDocument.set(doc);
    this.detailErrorProblem.set(null);
    this.reissuePanelOpen.set(false);
    this.revokePanelOpen.set(false);
    this.revokeConfirmOpen.set(false);
    this.reissueForm.reset({ reason: '' });
    this.revokeForm.reset({ reason: '' });
    this.tokenCopied.set(false);
    this.drawerMode.set('detail');
  }

  protected openVerifyDrawer(prefillToken?: string): void {
    this.verificationResult.set(null);
    this.verificationNotFound.set(false);
    this.verificationErrorProblem.set(null);
    if (prefillToken) {
      this.verifyForm.controls.token.setValue(prefillToken);
    }
    this.drawerMode.set('verify');
  }

  protected closeDrawer(): void {
    if (this.submitting() || this.reissuing() || this.revoking() || this.verifying()) {
      return;
    }
    this.drawerMode.set(null);
    this.issueErrorProblem.set(null);
    this.detailErrorProblem.set(null);
    this.verificationErrorProblem.set(null);
    this.revokeConfirmOpen.set(false);
  }

  protected submitIssueDocument(): void {
    if (this.submitting()) {
      return;
    }

    this.updateSummonsValidation(this.issueForm.controls.documentType.value);

    if (this.issueForm.invalid) {
      this.issueForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.issueErrorProblem.set(null);

    const raw = this.issueForm.getRawValue();
    this.documentsApi
      .issueDocument({
        studentId: raw.studentId,
        documentType: raw.documentType,
        templateId: raw.templateId.trim() || null,
        summonsReason: raw.documentType === 'SUMMONS' ? raw.summonsReason.trim() : undefined,
        summonsDateTimeDakar:
          raw.documentType === 'SUMMONS' ? raw.summonsDateTimeDakar.trim() : undefined,
        note: raw.note.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.drawerMode.set(null);
          this.issueForm.reset({
            studentId: '',
            documentType: 'SCHOOLING_CERTIFICATE',
            templateId: '',
            summonsReason: '',
            summonsDateTimeDakar: '',
            note: '',
          });
          this.selectedIssueType.set('SCHOOLING_CERTIFICATE');
          this.updateSummonsValidation('SCHOOLING_CERTIFICATE');
          this.toastService.success(
            `Document ${created.documentNumber} émis pour ${created.studentName}.`,
            'Document émis'
          );
          this.reload();
        },
        error: (error: unknown) => {
          this.issueErrorProblem.set(parseProblemDetail(error));
          this.submitting.set(false);
        },
      });
  }

  protected downloadDocument(doc: OfficialDocumentRecord): void {
    if (this.downloadingId() === doc.id) {
      return;
    }
    this.downloadingId.set(doc.id);

    this.documentsApi
      .downloadDocument(doc.id, doc.fileName || `${doc.documentNumber}.pdf`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.downloadingId.set(null);
          this.triggerBrowserDownload(result.blob, result.fileName);
          this.toastService.success(
            `Téléchargement PDF démarré (${result.fileName}).`,
            'Téléchargement prêt'
          );
        },
        error: (error: unknown) => {
          this.downloadingId.set(null);
          const problem = parseProblemDetail(error);
          this.toastService.error(problem.detail, problem.title);
        },
      });
  }

  protected toggleReissuePanel(): void {
    this.detailErrorProblem.set(null);
    this.revokePanelOpen.set(false);
    this.reissuePanelOpen.update((open) => !open);
  }

  protected submitReissue(): void {
    const doc = this.selectedDocument();
    if (!doc || this.reissuing()) {
      return;
    }
    if (this.reissueForm.invalid) {
      this.reissueForm.markAllAsTouched();
      return;
    }

    this.reissuing.set(true);
    this.detailErrorProblem.set(null);
    const reason = this.reissueForm.controls.reason.value.trim();

    this.documentsApi
      .reissueDocument(doc.id, { reason })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (duplicate) => {
          this.reissuing.set(false);
          this.reissuePanelOpen.set(false);
          this.reissueForm.reset({ reason: '' });
          this.selectedDocument.set(duplicate);
          this.toastService.success(
            `Duplicata #${duplicate.editionNumber} (${duplicate.documentNumber}) émis avec succès.`,
            'Duplicata émis'
          );
          this.reload();
        },
        error: (error: unknown) => {
          this.detailErrorProblem.set(parseProblemDetail(error));
          this.reissuing.set(false);
        },
      });
  }

  protected toggleRevokePanel(): void {
    this.detailErrorProblem.set(null);
    this.reissuePanelOpen.set(false);
    this.revokePanelOpen.update((open) => !open);
  }

  protected requestRevokeConfirmation(): void {
    const doc = this.selectedDocument();
    if (!doc || doc.status === 'REVOKED' || this.revoking()) {
      return;
    }
    if (this.revokeForm.invalid) {
      this.revokeForm.markAllAsTouched();
      return;
    }
    this.revokeConfirmOpen.set(true);
  }

  protected cancelRevokeConfirmation(): void {
    if (!this.revoking()) {
      this.revokeConfirmOpen.set(false);
    }
  }

  protected confirmRevoke(): void {
    const doc = this.selectedDocument();
    if (!doc || this.revoking()) {
      return;
    }

    this.revoking.set(true);
    this.detailErrorProblem.set(null);
    const reason = this.revokeForm.controls.reason.value.trim();

    this.documentsApi
      .revokeDocument(doc.id, { reason })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (revoked) => {
          this.revoking.set(false);
          this.revokeConfirmOpen.set(false);
          this.revokePanelOpen.set(false);
          this.revokeForm.reset({ reason: '' });
          this.selectedDocument.set(revoked);
          this.toastService.success(
            `Le document ${revoked.documentNumber} a été révoqué de façon définitive.`,
            'Document révoqué'
          );
          this.reload();
        },
        error: (error: unknown) => {
          this.revoking.set(false);
          this.revokeConfirmOpen.set(false);
          this.detailErrorProblem.set(parseProblemDetail(error));
        },
      });
  }

  protected submitVerify(): void {
    if (this.verifying()) {
      return;
    }
    if (this.verifyForm.invalid) {
      this.verifyForm.markAllAsTouched();
      return;
    }

    const token = this.verifyForm.controls.token.value.trim();
    this.verifying.set(true);
    this.verificationResult.set(null);
    this.verificationNotFound.set(false);
    this.verificationErrorProblem.set(null);

    this.documentsApi
      .verifyDocument(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.verifying.set(false);
          this.verificationResult.set(result);
          if (result.validityStatus === 'VALID' && result.authentic) {
            this.toastService.success(
              `Document ${result.documentNumber} authentique et valide.`,
              'Vérification réussie'
            );
          }
        },
        error: (error: unknown) => {
          this.verifying.set(false);
          const problem = parseProblemDetail(error);
          if (problem.status === 404) {
            this.verificationNotFound.set(true);
          }
          this.verificationErrorProblem.set(problem);
        },
      });
  }

  protected copyVerificationToken(token: string): void {
    const ok = this.clipboard.copy(token);
    if (ok) {
      this.tokenCopied.set(true);
      if (this.copyTokenTimer !== null) {
        clearTimeout(this.copyTokenTimer);
      }
      this.copyTokenTimer = setTimeout(() => {
        this.tokenCopied.set(false);
        this.copyTokenTimer = null;
      }, 2500);
    }
  }

  protected printStudentCard(): void {
    const win = this.document.defaultView;
    if (win && typeof win.print === 'function') {
      win.print();
    }
  }

  protected documentTypeLabel(type: BackendDocumentType): string {
    return DOCUMENT_TYPE_LABELS[type];
  }

  protected documentTypeShortLabel(type: BackendDocumentType): string {
    switch (type) {
      case 'SCHOOLING_CERTIFICATE':
        return 'Certificat de scolarité';
      case 'ENROLLMENT_ATTESTATION':
        return "Attest. d'inscription";
      case 'ATTENDANCE_ATTESTATION':
        return "Attest. d'assiduité";
      case 'SUCCESS_ATTESTATION':
        return 'Attest. de réussite';
      case 'SUMMONS':
        return 'Convocation';
      case 'CUSTOM_ADMINISTRATIVE':
        return 'Autre document';
    }
  }

  protected documentTypeTone(type: BackendDocumentType): BadgeTone {
    switch (type) {
      case 'SCHOOLING_CERTIFICATE':
        return 'info';
      case 'SUMMONS':
        return 'warning';
      default:
        return 'neutral';
    }
  }

  protected documentStatusLabel(doc: OfficialDocumentRecord): string {
    if (doc.status === 'REVOKED' || doc.validityStatus === 'REVOKED') {
      return 'Révoqué';
    }
    if (doc.validityStatus === 'EXPIRED') {
      return 'Expiré';
    }
    if (doc.duplicate) {
      return 'Duplicata';
    }
    return 'Valide';
  }

  protected documentStatusTone(doc: OfficialDocumentRecord): BadgeTone {
    if (doc.status === 'REVOKED' || doc.validityStatus === 'REVOKED') {
      return 'error';
    }
    if (doc.validityStatus === 'EXPIRED') {
      return 'warning';
    }
    if (doc.duplicate) {
      return 'info';
    }
    return 'success';
  }

  protected verificationStatusLabel(result: DocumentVerificationResult): string {
    if (result.status === 'REVOKED' || result.validityStatus === 'REVOKED') {
      return 'Révoqué';
    }
    if (result.validityStatus === 'EXPIRED') {
      return 'Expiré';
    }
    return 'Valide';
  }

  protected verificationStatusTone(result: DocumentVerificationResult): BadgeTone {
    if (result.status === 'REVOKED' || result.validityStatus === 'REVOKED') {
      return 'error';
    }
    if (result.validityStatus === 'EXPIRED') {
      return 'warning';
    }
    return 'success';
  }

  protected shortSha256(hash: string): string {
    const trimmed = hash.trim();
    if (trimmed.length <= 16) {
      return trimmed || '—';
    }
    return `${trimmed.slice(0, 12)}…${trimmed.slice(-6)}`;
  }

  protected formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) {
      return '—';
    }
    if (bytes < 1024) {
      return `${Math.trunc(bytes)} o`;
    }
    return `${Math.round(bytes / 1024)} Ko`;
  }

  protected issueFieldError(
    field: 'studentId' | 'documentType' | 'summonsReason' | 'summonsDateTimeDakar' | 'note'
  ): string | null {
    const apiErr = this.issueApiFieldErrors()[field];
    if (apiErr) {
      return apiErr;
    }
    const control = this.issueForm.controls[field];
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      switch (field) {
        case 'studentId':
          return 'Veuillez sélectionner un élève.';
        case 'summonsReason':
          return 'Le motif de la convocation est obligatoire.';
        case 'summonsDateTimeDakar':
          return 'La date et l’heure du rendez-vous (Dakar) sont obligatoires.';
        default:
          return 'Ce champ est obligatoire.';
      }
    }
    if (control.hasError('minlength')) {
      return 'Veuillez saisir au moins 5 caractères.';
    }
    if (control.hasError('maxlength')) {
      return 'Le texte dépasse la longueur maximale autorisée.';
    }
    return 'Valeur invalide.';
  }

  protected reissueReasonError(): string | null {
    const control = this.reissueForm.controls.reason;
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Le motif de réédition est obligatoire.';
    }
    if (control.hasError('minlength')) {
      return 'Le motif doit contenir au moins 5 caractères.';
    }
    return 'Le motif ne doit pas dépasser 500 caractères.';
  }

  protected revokeReasonError(): string | null {
    const control = this.revokeForm.controls.reason;
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Le motif de révocation est obligatoire.';
    }
    if (control.hasError('minlength')) {
      return 'Le motif doit contenir au moins 5 caractères.';
    }
    return 'Le motif ne doit pas dépasser 500 caractères.';
  }

  protected verifyTokenError(): string | null {
    const control = this.verifyForm.controls.token;
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Veuillez saisir un jeton ou une référence de document.';
    }
    return 'Le jeton doit contenir au moins 4 caractères.';
  }

  private loadStudentsCatalog(): void {
    this.studentsApi
      .list({ page: 0, size: 50, sortBy: 'lastName', direction: 'ASC' })
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.students.set(
          result.content.map((student) => ({
            id: student.id,
            fullName: student.fullName,
            matricule: student.matricule,
            className: student.className,
            guardianName: student.guardianName,
          }))
        );
      });
  }

  private updateSummonsValidation(docType: BackendDocumentType): void {
    const reasonCtrl = this.issueForm.controls.summonsReason;
    const dateCtrl = this.issueForm.controls.summonsDateTimeDakar;

    if (docType === 'SUMMONS') {
      reasonCtrl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(300),
      ]);
      dateCtrl.setValidators([Validators.required]);
    } else {
      reasonCtrl.setValidators([Validators.maxLength(300)]);
      dateCtrl.clearValidators();
    }
    reasonCtrl.updateValueAndValidity({ emitEvent: false });
    dateCtrl.updateValueAndValidity({ emitEvent: false });
  }

  private triggerBrowserDownload(blob: Blob, fileName: string): void {
    const win = this.document.defaultView;
    if (!win || typeof win.URL?.createObjectURL !== 'function') {
      return;
    }
    const objectUrl = win.URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.rel = 'noopener';
    this.document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => win.URL.revokeObjectURL(objectUrl), 1000);
  }

  private readStateFromParamMap(paramMap: ParamMap): UrlFilterState {
    return {
      search: (paramMap.get('q') ?? '').trim(),
      typeFilter: parseTypeFilter(paramMap.get('type')),
      statusFilter: parseStatusFilter(paramMap.get('status')),
      page: parseZeroBasedPage(paramMap.get('page')),
    };
  }

  private isSameFilterState(other: UrlFilterState): boolean {
    return (
      other.search === this.searchQuery() &&
      other.typeFilter === this.selectedType() &&
      other.statusFilter === this.selectedStatus() &&
      other.page === this.currentPage()
    );
  }

  private applyLocalState(state: UrlFilterState): void {
    this.searchQuery.set(state.search);
    this.selectedType.set(state.typeFilter);
    this.selectedStatus.set(state.statusFilter);
    this.currentPage.set(state.page);
    if (this.searchControl.value !== state.search) {
      this.searchControl.setValue(state.search, { emitEvent: false });
    }
  }

  private applyStateAndSyncUrl(state: UrlFilterState): void {
    this.applyLocalState(state);
    this.syncUrlParams(state);
    this.triggerLoad(state);
  }

  private syncUrlParams(state: UrlFilterState): void {
    const queryParams: Params = {
      q: state.search || null,
      type: state.typeFilter === 'ALL' ? null : state.typeFilter,
      status: state.statusFilter === 'ALL' ? null : state.statusFilter,
      page: state.page > 0 ? String(state.page + 1) : null,
    };

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private triggerLoad(state: UrlFilterState): void {
    this.loadTrigger$.next({
      search: state.search || undefined,
      typeFilter: state.typeFilter,
      statusFilter: state.statusFilter,
      page: state.page,
      size: this.pageSize,
      sortBy: 'issuedAt',
      direction: 'DESC',
    });
  }
}
