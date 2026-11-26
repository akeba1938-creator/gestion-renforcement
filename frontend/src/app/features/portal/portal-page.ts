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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  LucideBell,
  LucideBookOpen,
  LucideCalendarCheck,
  LucideDownload,
  LucideEye,
  LucideFileText,
  LucideGraduationCap,
  LucideIdCard,
  LucideInbox,
  LucideMoon,
  LucidePrinter,
  LucideRefreshCw,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideSun,
  LucideUser,
  LucideWallet,
  LucideWifiOff,
  provideLucideConfig,
} from '@lucide/angular';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  ProblemDetail,
  extractFieldErrors,
  parseProblemDetail,
} from '../../core/models/problem-detail.model';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { ThemeService } from '../../core/services/theme.service';
import { DrawerComponent } from '../../shared/components/drawer/drawer';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatCardComponent, StatCardTone, StatCardTrendTone } from '../../shared/components/stat-card/stat-card';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge';
import { ToastService } from '../../shared/components/toast/toast.service';
import { DakarDatePipe } from '../../shared/pipes/dakar-date.pipe';
import { FcfaPipe } from '../../shared/pipes/fcfa.pipe';
import { InboxPanelComponent } from './components/inbox-panel';
import { StudentCardComponent } from './components/student-card';
import { InboxApiService } from './data-access/inbox-api.service';
import { PortalApiService } from './data-access/portal-api.service';
import {
  CommunicationChannel,
  ContactPreferenceDto,
  DocumentType,
  IssuedDocumentDto,
  PortalChildProfile,
  PortalOverviewData,
  PortalTab,
  StudentPeriodGradeSummaryDto,
  UpdateMyPreferenceRequestDto,
  formatFileSizeFr,
  formatPercentFr,
  formatScoreFr,
  getAttendanceEventMeta,
  getChannelLabel,
  getDocumentTypeLabel,
  getDocumentTypeTone,
  getDocumentValidityMeta,
  parsePortalTab,
} from './models/portal.model';

interface DocumentTypeOption {
  readonly value: DocumentType | 'ALL';
  readonly label: string;
}

const DOCUMENT_TYPE_OPTIONS: readonly DocumentTypeOption[] = [
  { value: 'ALL', label: 'Tous les documents' },
  { value: 'SCHOOLING_CERTIFICATE', label: 'Certificat de scolarité' },
  { value: 'SUCCESS_ATTESTATION', label: 'Bulletin / Attestation réussite' },
  { value: 'ENROLLMENT_ATTESTATION', label: "Attestation d'inscription" },
  { value: 'ATTENDANCE_ATTESTATION', label: "Attestation d'assiduité" },
  { value: 'SUMMONS', label: 'Convocation' },
  { value: 'CUSTOM_ADMINISTRATIVE', label: 'Document administratif' },
];

const PREFERRED_CHANNELS: readonly CommunicationChannel[] = ['IN_APP', 'SMS', 'WHATSAPP', 'EMAIL'];

const LANGUAGE_OPTIONS: readonly { readonly code: string; readonly label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'wo', label: 'Wolof' },
  { code: 'en', label: 'Anglais' },
];

/**
 * Main Parent / Student Portal (`/portal`) with URL-synced tabs:
 * `?tab=overview|documents|inbox|preferences`.
 */
@Component({
  selector: 'app-portal-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideLucideConfig({ strokeWidth: 1.75 }), FcfaPipe],
  imports: [
    ReactiveFormsModule,
    DakarDatePipe,
    FcfaPipe,
    DrawerComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonLoaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    StudentCardComponent,
    InboxPanelComponent,
    LucideBell,
    LucideBookOpen,
    LucideCalendarCheck,
    LucideDownload,
    LucideEye,
    LucideFileText,
    LucideGraduationCap,
    LucideIdCard,
    LucideInbox,
    LucideMoon,
    LucidePrinter,
    LucideRefreshCw,
    LucideSearch,
    LucideSlidersHorizontal,
    LucideSun,
    LucideUser,
    LucideWallet,
    LucideWifiOff,
  ],
  templateUrl: './portal-page.html',
})
export class PortalPageComponent implements OnInit {
  private readonly portalApi = inject(PortalApiService);
  private readonly inboxApi = inject(InboxApiService);
  private readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly networkStatus = inject(NetworkStatusService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly fcfaPipe = inject(FcfaPipe);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly documentTypeOptions = DOCUMENT_TYPE_OPTIONS;
  protected readonly preferredChannels = PREFERRED_CHANNELS;
  protected readonly languageOptions = LANGUAGE_OPTIONS;

  /* ---- Active tab synced with URL ?tab=... ---- */
  protected readonly activeTab = signal<PortalTab>('overview');

  /* ---- Children & active student ---- */
  protected readonly loadingChildren = signal<boolean>(true);
  protected readonly childrenError = signal<ProblemDetail | null>(null);
  protected readonly children = signal<readonly PortalChildProfile[]>([]);
  protected readonly selectedChildId = signal<string | null>(null);

  /* ---- Overview state ---- */
  protected readonly loadingOverview = signal<boolean>(true);
  protected readonly overviewError = signal<ProblemDetail | null>(null);
  protected readonly overview = signal<PortalOverviewData | null>(null);
  protected readonly cardDrawerOpen = signal<boolean>(false);

  /* ---- Unread inbox count for KPI & tab badge ---- */
  protected readonly unreadCount = signal<number>(0);

  /* ---- Documents state ---- */
  protected readonly loadingDocuments = signal<boolean>(false);
  protected readonly documentsError = signal<ProblemDetail | null>(null);
  protected readonly documents = signal<readonly IssuedDocumentDto[]>([]);
  protected readonly documentSearch = signal<string>('');
  protected readonly documentTypeFilter = signal<DocumentType | 'ALL'>('ALL');
  protected readonly downloadingDocumentId = signal<string | null>(null);

  /* ---- Preferences state ---- */
  protected readonly loadingPreferences = signal<boolean>(false);
  protected readonly preferencesLoaded = signal<boolean>(false);
  protected readonly preferencesError = signal<ProblemDetail | null>(null);
  protected readonly savingPreferences = signal<boolean>(false);
  protected readonly preferencesSaveError = signal<ProblemDetail | null>(null);
  protected readonly serverFieldErrors = signal<Readonly<Record<string, string>>>({});
  protected readonly preferencesSubmitted = signal<boolean>(false);
  private readonly preferencesFormVersion = signal<number>(0);

  protected readonly preferencesForm = this.formBuilder.nonNullable.group({
    inAppEnabled: [true],
    smsEnabled: [true],
    whatsappEnabled: [true],
    emailEnabled: [false],
    marketingOptIn: [false],
    preferredChannel: ['IN_APP' as CommunicationChannel, [Validators.required]],
    preferredLanguage: ['fr', [Validators.required, Validators.maxLength(10)]],
    quietHoursStart: [''],
    quietHoursEnd: [''],
  });

  /* ---- Derived signals ---- */
  protected readonly isStudentRole = computed<boolean>(
    () => this.authService.role() === 'STUDENT'
  );

  protected readonly pageTitle = computed<string>(() =>
    this.isStudentRole() ? 'Mon espace élève' : 'Espace Famille'
  );

  protected readonly selectedChild = computed<PortalChildProfile | null>(() => {
    const id = this.selectedChildId();
    const list = this.children();
    if (!id) {
      return list[0] ?? null;
    }
    return list.find((child) => child.id === id) ?? list[0] ?? null;
  });

  protected readonly pageSubtitle = computed<string>(() => {
    const child = this.selectedChild();
    if (!child) {
      return this.isStudentRole()
        ? 'Suivi scolaire, documents officiels et notifications.'
        : 'Suivez la scolarité, les documents et les messages de vos enfants.';
    }
    return `${child.fullName} · ${child.classRoomName} · Année ${child.academicYearCode}`;
  });

  protected readonly latestGradeSummary = computed<StudentPeriodGradeSummaryDto | null>(() => {
    const summaries = this.overview()?.report.gradeSummaries ?? [];
    return summaries[0] ?? null;
  });

  /* ---- 4 KPIs ---- */
  protected readonly kpiAverageValue = computed<string>(() => {
    const summary = this.latestGradeSummary();
    return summary ? formatScoreFr(summary.generalAverage, summary.gradingScale || 20) : '—';
  });

  protected readonly kpiAverageTrend = computed<string>(() => {
    const summary = this.latestGradeSummary();
    if (!summary) {
      return 'En attente';
    }
    if (summary.rankInClass && summary.classSize > 0) {
      const suffix = summary.rankInClass === 1 ? 'er' : 'e';
      return `Rang ${summary.rankInClass}${suffix} / ${summary.classSize}`;
    }
    return summary.mention || 'Évalué';
  });

  protected readonly kpiAverageDescription = computed<string>(() => {
    const summary = this.latestGradeSummary();
    if (!summary) {
      return 'Aucun bulletin publié';
    }
    return summary.classAverage !== null
      ? `Moy. classe : ${formatScoreFr(summary.classAverage, summary.gradingScale || 20)}`
      : summary.mention || 'Trimestre en cours';
  });

  protected readonly kpiAttendanceValue = computed<string>(() => {
    const att = this.overview()?.report.attendanceSummary;
    return att ? formatPercentFr(att.attendanceRatePercent) : '—';
  });

  protected readonly kpiAttendanceTrend = computed<string>(() => {
    const att = this.overview()?.report.attendanceSummary;
    if (!att) {
      return '—';
    }
    if (att.unjustifiedAbsenceCount > 0) {
      return `${att.unjustifiedAbsenceCount} non justifiée${att.unjustifiedAbsenceCount > 1 ? 's' : ''}`;
    }
    if (att.lateCount > 0) {
      return `${att.lateCount} retard${att.lateCount > 1 ? 's' : ''}`;
    }
    return 'Assidu';
  });

  protected readonly kpiAttendanceTrendTone = computed<StatCardTrendTone>(() => {
    const att = this.overview()?.report.attendanceSummary;
    if (!att) {
      return 'neutral';
    }
    if (att.unjustifiedAbsenceCount > 0) {
      return 'error';
    }
    if (att.lateCount > 0) {
      return 'warning';
    }
    return 'success';
  });

  protected readonly kpiAttendanceDescription = computed<string>(() => {
    const att = this.overview()?.report.attendanceSummary;
    if (!att) {
      return 'Aucune séance enregistrée';
    }
    return `${att.presentCount} / ${att.totalSessions} séances suivies`;
  });

  protected readonly kpiBalanceValue = computed<string>(() => {
    const fin = this.overview()?.report.financialSummary;
    return fin ? this.fcfaPipe.transform(fin.totalBalanceXof) : '—';
  });

  protected readonly kpiBalanceTone = computed<StatCardTone>(() => {
    const fin = this.overview()?.report.financialSummary;
    if (!fin) {
      return 'neutral';
    }
    return fin.totalBalanceXof > 0 ? 'warning' : 'success';
  });

  protected readonly kpiBalanceTrend = computed<string>(() => {
    const fin = this.overview()?.report.financialSummary;
    if (!fin) {
      return '—';
    }
    if (fin.totalBalanceXof <= 0) {
      return 'À jour';
    }
    if (fin.overdueInstallmentCount > 0) {
      return `${fin.overdueInstallmentCount} échéance${fin.overdueInstallmentCount > 1 ? 's' : ''}`;
    }
    return 'En cours';
  });

  protected readonly kpiBalanceTrendTone = computed<StatCardTrendTone>(() => {
    const fin = this.overview()?.report.financialSummary;
    if (!fin) {
      return 'neutral';
    }
    if (fin.totalBalanceXof <= 0) {
      return 'success';
    }
    return fin.overdueInstallmentCount > 0 ? 'warning' : 'info';
  });

  protected readonly kpiBalanceDescription = computed<string>(() => {
    const fin = this.overview()?.report.financialSummary;
    if (!fin) {
      return 'Situation financière';
    }
    return `Réglé : ${this.fcfaPipe.transform(fin.totalPaidXof)}`;
  });

  protected readonly kpiUnreadValue = computed<string>(() => String(this.unreadCount()));

  protected readonly kpiUnreadTrend = computed<string>(() =>
    this.unreadCount() > 0 ? 'À consulter' : 'Boîte à jour'
  );

  protected readonly kpiUnreadTrendTone = computed<StatCardTrendTone>(() =>
    this.unreadCount() > 0 ? 'info' : 'success'
  );

  protected readonly paymentProgressPercent = computed<number>(() => {
    const fin = this.overview()?.report.financialSummary;
    if (!fin || fin.totalNetXof <= 0) {
      return 100;
    }
    return Math.max(0, Math.min(100, Math.round((fin.totalPaidXof / fin.totalNetXof) * 100)));
  });

  protected readonly hasActiveDocumentFilters = computed<boolean>(
    () => this.documentSearch().trim().length > 0 || this.documentTypeFilter() !== 'ALL'
  );

  protected readonly quietHoursError = computed<string | null>(() => {
    this.preferencesFormVersion();
    const serverMsg =
      this.serverFieldErrors()['quietHoursStart'] ?? this.serverFieldErrors()['quietHoursEnd'];
    if (serverMsg) {
      return serverMsg;
    }
    if (!this.preferencesSubmitted()) {
      return null;
    }
    const start = this.preferencesForm.controls.quietHoursStart.value.trim();
    const end = this.preferencesForm.controls.quietHoursEnd.value.trim();
    if ((start && !end) || (!start && end)) {
      return 'Renseignez à la fois l’heure de début et l’heure de fin des heures calmes.';
    }
    return null;
  });

  constructor() {
    this.preferencesForm.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.preferencesFormVersion.update((v) => v + 1);
    });

    this.preferencesForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (Object.keys(this.serverFieldErrors()).length > 0) {
        this.serverFieldErrors.set({});
      }
      if (this.preferencesSaveError()) {
        this.preferencesSaveError.set(null);
      }
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const nextTab = parsePortalTab(params.get('tab'));
        this.activeTab.set(nextTab);
        if (nextTab === 'preferences' && !this.preferencesLoaded() && !this.loadingPreferences()) {
          this.loadPreferences();
        }
      });

    this.loadInitialData();
  }

  protected selectTab(tab: PortalTab): void {
    if (this.activeTab() === tab) {
      return;
    }
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
    });

    if (tab === 'documents' && this.selectedChildId()) {
      this.loadDocuments();
    } else if (tab === 'preferences' && !this.preferencesLoaded()) {
      this.loadPreferences();
    }
  }

  protected loadInitialData(): void {
    this.loadingChildren.set(true);
    this.childrenError.set(null);

    forkJoin({
      children: this.portalApi.listChildren(),
      unread: this.inboxApi
        .getUnreadCount()
        .pipe(catchError(() => of({ unreadCount: 0 }))),
    })
      .pipe(
        finalize(() => this.loadingChildren.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ children, unread }) => {
          this.children.set(children);
          this.unreadCount.set(unread.unreadCount);

          const firstChildId = children[0]?.id ?? null;
          this.selectedChildId.set(firstChildId);

          if (firstChildId) {
            this.loadOverviewForStudent(firstChildId);
            this.loadDocuments(firstChildId);
          } else {
            this.loadingOverview.set(false);
            this.overview.set(null);
          }

          if (this.activeTab() === 'preferences' && !this.preferencesLoaded()) {
            this.loadPreferences();
          }
        },
        error: (err: unknown) => {
          this.loadingOverview.set(false);
          this.childrenError.set(parseProblemDetail(err));
        },
      });
  }

  protected selectChild(childId: string): void {
    if (this.selectedChildId() === childId) {
      return;
    }
    this.selectedChildId.set(childId);
    this.loadOverviewForStudent(childId);
    this.loadDocuments(childId);
  }

  protected loadOverviewForStudent(studentId?: string): void {
    const targetId = studentId ?? this.selectedChildId();
    if (!targetId) {
      return;
    }
    this.loadingOverview.set(true);
    this.overviewError.set(null);

    this.portalApi
      .getStudentOverview(targetId)
      .pipe(
        finalize(() => this.loadingOverview.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data) => {
          this.overview.set(data);
        },
        error: (err: unknown) => {
          this.overviewError.set(parseProblemDetail(err));
        },
      });
  }

  protected loadDocuments(studentId?: string): void {
    const targetId = studentId ?? this.selectedChildId();
    if (!targetId) {
      return;
    }
    this.loadingDocuments.set(true);
    this.documentsError.set(null);

    this.portalApi
      .listDocuments({
        studentId: targetId,
        documentType: this.documentTypeFilter(),
        search: this.documentSearch(),
        page: 0,
        size: 30,
      })
      .pipe(
        finalize(() => this.loadingDocuments.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (page) => {
          this.documents.set(page.content);
        },
        error: (err: unknown) => {
          this.documentsError.set(parseProblemDetail(err));
        },
      });
  }

  protected onDocumentSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.documentSearch.set(input?.value ?? '');
    this.loadDocuments();
  }

  protected onDocumentTypeChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (!select) {
      return;
    }
    this.documentTypeFilter.set(select.value as DocumentType | 'ALL');
    this.loadDocuments();
  }

  protected resetDocumentFilters(): void {
    this.documentSearch.set('');
    this.documentTypeFilter.set('ALL');
    this.loadDocuments();
  }

  protected downloadDocument(doc: IssuedDocumentDto): void {
    if (this.downloadingDocumentId() !== null || !this.networkStatus.isOnline()) {
      return;
    }
    this.downloadingDocumentId.set(doc.id);

    this.portalApi
      .downloadDocument(doc.id, doc.fileName)
      .pipe(
        finalize(() => this.downloadingDocumentId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (file) => {
          this.triggerBrowserDownload(file.blob, file.fileName);
          this.toastService.success(`Document « ${doc.title} » téléchargé.`);
        },
        error: (err: unknown) => {
          const problem = parseProblemDetail(err);
          this.toastService.error(problem.detail, problem.title);
        },
      });
  }

  protected openCardDrawer(): void {
    this.cardDrawerOpen.set(true);
  }

  protected closeCardDrawer(): void {
    this.cardDrawerOpen.set(false);
  }

  protected printStudentCard(): void {
    const win = this.document.defaultView;
    if (win && typeof win.print === 'function') {
      win.print();
    }
  }

  protected onUnreadCountChange(count: number): void {
    this.unreadCount.set(count);
  }

  protected loadPreferences(): void {
    this.loadingPreferences.set(true);
    this.preferencesError.set(null);

    this.portalApi
      .getMyPreferences()
      .pipe(
        finalize(() => this.loadingPreferences.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (prefs) => {
          this.applyPreferencesToForm(prefs);
          this.preferencesLoaded.set(true);
        },
        error: (err: unknown) => {
          this.preferencesError.set(parseProblemDetail(err));
        },
      });
  }

  protected savePreferences(): void {
    if (this.savingPreferences() || !this.networkStatus.isOnline()) {
      return;
    }
    this.preferencesSubmitted.set(true);
    this.preferencesForm.markAllAsTouched();
    this.preferencesFormVersion.update((v) => v + 1);

    if (this.preferencesForm.invalid || this.quietHoursError()) {
      return;
    }

    const raw = this.preferencesForm.getRawValue();
    const payload: UpdateMyPreferenceRequestDto = {
      inAppEnabled: raw.inAppEnabled,
      smsEnabled: raw.smsEnabled,
      whatsappEnabled: raw.whatsappEnabled,
      emailEnabled: raw.emailEnabled,
      marketingOptIn: raw.marketingOptIn,
      preferredChannel: raw.preferredChannel,
      preferredLanguage: raw.preferredLanguage.trim() || 'fr',
      quietHoursStart: raw.quietHoursStart.trim() ? raw.quietHoursStart.trim() : null,
      quietHoursEnd: raw.quietHoursEnd.trim() ? raw.quietHoursEnd.trim() : null,
    };

    this.savingPreferences.set(true);
    this.preferencesSaveError.set(null);
    this.serverFieldErrors.set({});

    this.portalApi
      .updateMyPreferences(payload)
      .pipe(
        finalize(() => this.savingPreferences.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.applyPreferencesToForm(updated);
          this.preferencesSubmitted.set(false);
          this.toastService.success('Vos préférences de communication ont été enregistrées.');
        },
        error: (err: unknown) => {
          const problem = parseProblemDetail(err);
          this.preferencesSaveError.set(problem);
          this.serverFieldErrors.set(extractFieldErrors(problem));
        },
      });
  }

  /* ---- Template formatting helpers ---- */
  protected formatScore(score: number | null | undefined, scale = 20): string {
    return formatScoreFr(score, scale);
  }

  protected formatFileSize(bytes: number): string {
    return formatFileSizeFr(bytes);
  }

  protected documentTypeLabel(type: DocumentType): string {
    return getDocumentTypeLabel(type);
  }

  protected documentTypeTone(type: DocumentType) {
    return getDocumentTypeTone(type);
  }

  protected documentValidityMeta(doc: IssuedDocumentDto) {
    return getDocumentValidityMeta(doc.validityStatus);
  }

  protected attendanceEventMeta(status: 'ABSENT_UNJUSTIFIED' | 'ABSENT_JUSTIFIED' | 'LATE') {
    return getAttendanceEventMeta(status);
  }

  protected channelLabel(channel: CommunicationChannel): string {
    return getChannelLabel(channel);
  }

  private applyPreferencesToForm(prefs: ContactPreferenceDto): void {
    this.preferencesForm.reset({
      inAppEnabled: prefs.inAppEnabled,
      smsEnabled: prefs.smsEnabled,
      whatsappEnabled: prefs.whatsappEnabled,
      emailEnabled: prefs.emailEnabled,
      marketingOptIn: prefs.marketingOptIn,
      preferredChannel: prefs.preferredChannel,
      preferredLanguage: prefs.preferredLanguage || 'fr',
      quietHoursStart: prefs.quietHoursStart?.slice(0, 5) ?? '',
      quietHoursEnd: prefs.quietHoursEnd?.slice(0, 5) ?? '',
    });
  }

  private triggerBrowserDownload(blob: Blob, fileName: string): void {
    const win = this.document.defaultView;
    if (!win || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.rel = 'noopener';
    this.document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
