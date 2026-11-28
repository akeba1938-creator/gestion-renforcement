import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideCheck,
  LucideCheckCheck,
  LucideRefreshCw,
  provideLucideConfig,
} from '@lucide/angular';
import { finalize, forkJoin } from 'rxjs';
import { ProblemDetail, parseProblemDetail } from '../../../core/models/problem-detail.model';
import { NetworkStatusService } from '../../../core/services/network-status.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { ErrorStateComponent } from '../../../shared/components/error-state/error-state';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { DakarDatePipe } from '../../../shared/pipes/dakar-date.pipe';
import { InboxApiService } from '../data-access/inbox-api.service';
import {
  InboxMessageDto,
  MessageCategory,
  getMessageCategoryMeta,
} from '../models/portal.model';

interface CategoryOption {
  readonly value: MessageCategory | 'ALL';
  readonly label: string;
}

const INBOX_CATEGORY_OPTIONS: readonly CategoryOption[] = [
  { value: 'ALL', label: 'Toutes les catégories' },
  { value: 'REPORT_CARD_PUBLISHED', label: 'Bulletins' },
  { value: 'ABSENCE_ALERT', label: 'Absences & retards' },
  { value: 'PAYMENT_RECEIPT', label: 'Reçus de paiement' },
  { value: 'PAYMENT_DUE_REMINDER', label: 'Échéances scolarité' },
  { value: 'SUMMONS', label: 'Convocations' },
  { value: 'ANNOUNCEMENT', label: 'Annonces' },
];

/**
 * Reusable in-app notifications inbox panel backing both `/portal?tab=inbox`
 * and `/portal/inbox`.
 */
@Component({
  selector: 'app-inbox-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideLucideConfig({ strokeWidth: 1.75 })],
  imports: [
    DakarDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
    LucideCheck,
    LucideCheckCheck,
    LucideRefreshCw,
  ],
  template: `
    <section class="space-y-4" aria-label="Messagerie et notifications">
      <!-- Toolbar -->
      <div class="rounded-xl border border-base-300/80 bg-base-100 p-4 shadow-xs">
        <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <span class="mb-1.5 block text-xs font-medium text-base-content/70">Affichage</span>
              <div
                role="group"
                aria-label="Filtrer les notifications par statut de lecture"
                class="inline-flex w-full rounded-lg border border-base-300 bg-base-200/70 p-0.5 sm:w-auto"
              >
                <button
                  type="button"
                  class="min-h-10 flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out motion-reduce:transition-none sm:min-h-8 sm:flex-initial"
                  [class.bg-base-100]="!unreadOnly()"
                  [class.text-base-content]="!unreadOnly()"
                  [class.shadow-xs]="!unreadOnly()"
                  [class.text-base-content/70]="unreadOnly()"
                  [attr.aria-pressed]="!unreadOnly()"
                  (click)="setUnreadOnly(false)"
                >
                  Toutes
                </button>
                <button
                  type="button"
                  class="min-h-10 flex-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none sm:min-h-8 sm:flex-initial"
                  [class.bg-base-100]="unreadOnly()"
                  [class.text-base-content]="unreadOnly()"
                  [class.shadow-xs]="unreadOnly()"
                  [class.text-base-content/70]="!unreadOnly()"
                  [attr.aria-pressed]="unreadOnly()"
                  (click)="setUnreadOnly(true)"
                >
                  Non lues ({{ unreadCount() }})
                </button>
              </div>
            </div>

            <div class="min-w-0 sm:w-56">
              <label
                for="inbox-category-filter"
                class="mb-1.5 block text-xs font-medium text-base-content/70"
              >
                Catégorie
              </label>
              <select
                id="inbox-category-filter"
                class="select select-bordered select-sm min-h-11 w-full rounded-lg bg-base-100 sm:min-h-9"
                [value]="selectedCategory()"
                (change)="onCategoryChange($event)"
              >
                @for (option of categoryOptions; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn btn-outline btn-sm min-h-11 gap-1.5 rounded-lg sm:min-h-9"
              [disabled]="loading()"
              (click)="loadInbox()"
            >
              <svg lucideRefreshCw [strokeWidth]="1.75" class="h-4 w-4 shrink-0" aria-hidden="true"></svg>
              <span>Actualiser</span>
            </button>
            <button
              type="button"
              class="btn btn-primary btn-sm min-h-11 gap-1.5 rounded-lg whitespace-nowrap sm:min-h-9"
              [disabled]="unreadCount() === 0 || markingAllRead() || !networkStatus.isOnline()"
              [attr.aria-busy]="markingAllRead()"
              (click)="markAllAsRead()"
              data-testid="mark-all-read-btn"
            >
              @if (markingAllRead()) {
                <span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
              } @else {
                <svg lucideCheckCheck [strokeWidth]="1.75" class="h-4 w-4 shrink-0" aria-hidden="true"></svg>
              }
              <span>Tout marquer comme lu</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Content states -->
      @if (loading()) {
        <app-skeleton-loader
          variant="card"
          [count]="4"
          ariaLabel="Chargement de la messagerie…"
        />
      } @else if (error(); as problem) {
        <app-error-state
          [problem]="problem"
          [retrying]="loading()"
          (retry)="loadInbox()"
        />
      } @else if (messages().length === 0) {
        @if (hasActiveFilters()) {
          <app-empty-state
            variant="filtered"
            title="Aucune notification correspondante"
            description="Aucun message ne correspond aux critères de filtrage sélectionnés."
            actionLabel="Réinitialiser les filtres"
            (action)="resetFilters()"
          />
        } @else {
          <app-empty-state
            variant="empty"
            icon="inbox"
            title="Votre boîte de réception est vide"
            description="Les notifications de l’établissement (bulletins, absences, paiements et convocations) apparaîtront ici."
          />
        }
      } @else {
        <ul class="space-y-3" data-testid="inbox-message-list">
          @for (msg of messages(); track msg.id) {
            <li
              class="rounded-xl border bg-base-100 p-4 shadow-xs transition-colors duration-150 ease-out motion-reduce:transition-none sm:p-5"
              [class.border-primary/35]="!msg.read"
              [class.border-base-300/80]="msg.read"
            >
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0 flex-1 space-y-2">
                  <div class="flex flex-wrap items-center gap-2">
                    @if (!msg.read) {
                      <span
                        class="h-2 w-2 shrink-0 rounded-full bg-primary"
                        aria-hidden="true"
                      ></span>
                      <span class="sr-only">Non lu</span>
                    }
                    <app-status-badge
                      [label]="categoryMeta(msg.category).label"
                      [tone]="categoryMeta(msg.category).tone"
                    />
                    <span class="text-xs text-base-content/60 tabular-nums">
                      {{ msg.createdAt | dakarDate: 'datetime' }}
                    </span>
                  </div>

                  <h3 class="font-display text-sm font-semibold tracking-tight text-base-content sm:text-base">
                    {{ msg.subject }}
                  </h3>

                  <p class="text-sm leading-relaxed text-base-content/80">
                    {{ msg.body }}
                  </p>
                </div>

                <div class="flex shrink-0 items-center sm:pt-0.5">
                  @if (!msg.read) {
                    <button
                      type="button"
                      class="btn btn-outline btn-sm min-h-11 gap-1.5 rounded-lg whitespace-nowrap sm:min-h-8"
                      [disabled]="markingReadId() === msg.id || markingAllRead() || !networkStatus.isOnline()"
                      [attr.aria-busy]="markingReadId() === msg.id"
                      (click)="markAsRead(msg)"
                    >
                      @if (markingReadId() === msg.id) {
                        <span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
                      } @else {
                        <svg lucideCheck [strokeWidth]="1.75" class="h-4 w-4 shrink-0" aria-hidden="true"></svg>
                      }
                      <span>Marquer comme lu</span>
                    </button>
                  } @else {
                    <app-status-badge label="Lu" tone="neutral" [showDot]="false" />
                  }
                </div>
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class InboxPanelComponent implements OnInit {
  private readonly inboxApi = inject(InboxApiService);
  private readonly toastService = inject(ToastService);
  protected readonly networkStatus = inject(NetworkStatusService);
  private readonly destroyRef = inject(DestroyRef);

  readonly unreadCountChange = output<number>();

  protected readonly categoryOptions = INBOX_CATEGORY_OPTIONS;
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<ProblemDetail | null>(null);
  protected readonly messages = signal<readonly InboxMessageDto[]>([]);
  protected readonly unreadCount = signal<number>(0);
  protected readonly unreadOnly = signal<boolean>(false);
  protected readonly selectedCategory = signal<MessageCategory | 'ALL'>('ALL');
  protected readonly markingReadId = signal<string | null>(null);
  protected readonly markingAllRead = signal<boolean>(false);

  protected readonly hasActiveFilters = computed<boolean>(
    () => this.unreadOnly() || this.selectedCategory() !== 'ALL'
  );

  ngOnInit(): void {
    this.loadInbox();
  }

  protected loadInbox(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      page: this.inboxApi.listMessages({
        unreadOnly: this.unreadOnly(),
        category: this.selectedCategory(),
        page: 0,
        size: 30,
      }),
      unread: this.inboxApi.getUnreadCount(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ page, unread }) => {
          this.messages.set(page.content);
          this.unreadCount.set(unread.unreadCount);
          this.unreadCountChange.emit(unread.unreadCount);
        },
        error: (err: unknown) => {
          this.error.set(parseProblemDetail(err));
        },
      });
  }

  protected setUnreadOnly(value: boolean): void {
    if (this.unreadOnly() === value) {
      return;
    }
    this.unreadOnly.set(value);
    this.loadInbox();
  }

  protected onCategoryChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (!select) {
      return;
    }
    this.selectedCategory.set(select.value as MessageCategory | 'ALL');
    this.loadInbox();
  }

  protected resetFilters(): void {
    this.unreadOnly.set(false);
    this.selectedCategory.set('ALL');
    this.loadInbox();
  }

  protected markAsRead(message: InboxMessageDto): void {
    if (message.read || this.markingReadId() !== null || !this.networkStatus.isOnline()) {
      return;
    }
    this.markingReadId.set(message.id);
    this.inboxApi
      .markAsRead(message.id)
      .pipe(
        finalize(() => this.markingReadId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.messages.update((items) =>
            this.unreadOnly()
              ? items.filter((item) => item.id !== updated.id)
              : items.map((item) => (item.id === updated.id ? updated : item))
          );
          const nextUnread = Math.max(0, this.unreadCount() - 1);
          this.unreadCount.set(nextUnread);
          this.unreadCountChange.emit(nextUnread);
          this.toastService.success('Notification marquée comme lue.');
        },
        error: (err: unknown) => {
          const problem = parseProblemDetail(err);
          this.toastService.error(problem.detail, problem.title);
        },
      });
  }

  protected markAllAsRead(): void {
    if (this.unreadCount() === 0 || this.markingAllRead() || !this.networkStatus.isOnline()) {
      return;
    }
    this.markingAllRead.set(true);
    this.inboxApi
      .markAllAsRead()
      .pipe(
        finalize(() => this.markingAllRead.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (result) => {
          const nowIso = new Date().toISOString();
          this.messages.update((items) =>
            this.unreadOnly()
              ? []
              : items.map((item) => ({
                  ...item,
                  status: 'READ' as const,
                  read: true,
                  readAt: item.readAt ?? nowIso,
                }))
          );
          this.unreadCount.set(0);
          this.unreadCountChange.emit(0);
          this.toastService.success(
            result.markedCount > 1
              ? `${result.markedCount} notifications marquées comme lues.`
              : 'Toutes les notifications sont marquées comme lues.'
          );
        },
        error: (err: unknown) => {
          const problem = parseProblemDetail(err);
          this.toastService.error(problem.detail, problem.title);
        },
      });
  }

  protected categoryMeta(category: MessageCategory) {
    return getMessageCategoryMeta(category);
  }
}
