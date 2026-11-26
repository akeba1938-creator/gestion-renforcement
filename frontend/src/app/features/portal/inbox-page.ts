import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideWifiOff, provideLucideConfig } from '@lucide/angular';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { BreadcrumbItem, PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { InboxPanelComponent } from './components/inbox-panel';

/**
 * Dedicated lazy-loaded Inbox page (`/portal/inbox`).
 */
@Component({
  selector: 'app-inbox-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideLucideConfig({ strokeWidth: 1.75 })],
  imports: [RouterLink, PageHeaderComponent, InboxPanelComponent, LucideArrowLeft, LucideWifiOff],
  template: `
    <div class="space-y-6">
      <app-page-header
        title="Messagerie & Notifications"
        [subtitle]="unreadSubtitle()"
        [breadcrumbs]="breadcrumbs"
      >
        <a
          pageHeaderActions
          routerLink="/portal"
          class="btn btn-outline btn-sm min-h-11 gap-1.5 rounded-lg sm:min-h-9"
        >
          <svg lucideArrowLeft [strokeWidth]="1.75" class="h-4 w-4 shrink-0" aria-hidden="true"></svg>
          <span>Retour au portail</span>
        </a>
      </app-page-header>

      @if (!networkStatus.isOnline()) {
        <div
          role="status"
          aria-live="polite"
          class="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning"
        >
          <svg lucideWifiOff [strokeWidth]="1.75" class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true"></svg>
          <p>
            Vous êtes hors-ligne. Les notifications déjà chargées restent consultables, mais le marquage comme lu nécessite une connexion active.
          </p>
        </div>
      }

      <app-inbox-panel (unreadCountChange)="onUnreadCountChange($event)" />
    </div>
  `,
})
export class InboxPageComponent {
  protected readonly networkStatus = inject(NetworkStatusService);
  protected readonly unreadCount = signal<number>(0);

  protected readonly breadcrumbs: readonly BreadcrumbItem[] = [
    { label: 'Portail', route: '/portal' },
    { label: 'Messagerie' },
  ];

  protected unreadSubtitle(): string {
    const count = this.unreadCount();
    if (count === 0) {
      return 'Toutes vos notifications sont à jour.';
    }
    return count === 1
      ? '1 notification non lue à consulter.'
      : `${count} notifications non lues à consulter.`;
  }

  protected onUnreadCountChange(count: number): void {
    this.unreadCount.set(count);
  }
}
