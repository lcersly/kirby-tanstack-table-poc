import { Component, inject, input, output, signal } from '@angular/core';
import { AvatarComponent } from '@kirbydesign/designsystem/avatar';
import { ButtonComponent } from '@kirbydesign/designsystem/button';
import { CardComponent } from '@kirbydesign/designsystem/card';
import { DropdownComponent } from '@kirbydesign/designsystem/dropdown';
import { IconComponent } from '@kirbydesign/designsystem/icon';
import { ItemComponent } from '@kirbydesign/designsystem/item';
import { COMPONENT_PROPS, ModalController, ModalFooterComponent } from '@kirbydesign/designsystem/modal';
import { PageTitleComponent } from '@kirbydesign/designsystem/page';
import { SectionHeaderComponent } from '@kirbydesign/designsystem/section-header';
import { ToggleComponent } from '@kirbydesign/designsystem/toggle';
import { showPayeeCheckHelp } from './payee-check-help';
import { ToBodyDirective } from './to-body';

export type MatchAction = 'Godkend automatisk' | 'Afvis';

export interface PayeeCheckSettings {
  active: boolean;
  tight: MatchAction;
  unavailable: MatchAction;
  none: MatchAction;
}

export const DEFAULT_SETTINGS: PayeeCheckSettings = {
  active: true,
  tight: 'Godkend automatisk',
  unavailable: 'Godkend automatisk',
  none: 'Afvis',
};

export function isLessSafe(before: PayeeCheckSettings, after: PayeeCheckSettings) {
  if (before.active && !after.active) return true;
  if (!after.active) return false;
  return (['tight', 'unavailable', 'none'] as const).some(
    (k) => after[k] === 'Godkend automatisk' && (!before.active || before[k] === 'Afvis'),
  );
}

const ACTIONS: MatchAction[] = ['Godkend automatisk', 'Afvis'];

/** Dialog til at aktivere/deaktivere tjek af beløbsmodtager og (for en hel integration) vælge automatisk betalingsgodkendelse */
@Component({
  selector: 'app-payee-check-settings-modal',
  imports: [
    AvatarComponent,
    ButtonComponent,
    CardComponent,
    DropdownComponent,
    IconComponent,
    ItemComponent,
    ModalFooterComponent,
    PageTitleComponent,
    SectionHeaderComponent,
    ToggleComponent,
  ],
  template: `
    <kirby-page-title>
      <span class="modal-title">
        <span>{{ props.title }}</span>
        <span class="kirby-text-small muted">{{ props.subtitle }}</span>
      </span>
    </kirby-page-title>
    <div class="content">
      <div>
        <kirby-section-header>
          <h3 heading>Tjek af beløbsmodtager</h3>
        </kirby-section-header>
        <p class="kirby-text-normal intro">
          Når tjek af beløbsmodtager er aktiveret, tjekker vi, om det angivne modtagernavn på indlæste betalinger matcher med ejeren på det angivne kontonummer.
          Hvis oplysningerne ikke matcher, er der risiko for svindel eller fejlplacering af dine betalinger.
          <a href="#" (click)="$event.preventDefault(); showHelp()">Læs mere</a>
        </p>
      </div>

      <kirby-item class="toggle-row">
        <div class="item-text">
          <div class="kirby-text-normal">Tjek beløbsmodtager på leverancer</div>
          <div class="kirby-text-small muted">Aktivering anbefales</div>
        </div>
        <kirby-toggle slot="end" aria-label="Tjek beløbsmodtager på leverancer" [checked]="active()" (checkedChange)="active.set($event)"></kirby-toggle>
      </kirby-item>

      @if (active()) {
        <kirby-card>
          <div class="card-head">
            <kirby-section-header>
              <h3 heading>Automatisk betalingsgodkendelse</h3>
            </kirby-section-header>
            <p class="kirby-text-small">
              Aktiver automatisk betalingsgodkendelse af betalinger uden match
            </p>
          </div>
          <div class="rows">
          @for (row of rows; track row.key) {
            <kirby-item>
              <kirby-avatar slot="start" size="xs" [class]="row.tone"><kirby-icon [name]="row.icon"></kirby-icon></kirby-avatar>
              <div class="kirby-text-normal">{{ row.label }}</div>
              <kirby-dropdown
                slot="end"
                size="md"
                [attr.aria-label]="row.label"
                [items]="actions"
                [selectedIndex]="actions.indexOf(settings()[row.key])"
                (change)="set(row.key, $event)"
              ></kirby-dropdown>
            </kirby-item>
          }
          </div>
        </kirby-card>
      }
    </div>
    <kirby-modal-footer>
      <div class="footer">
        <button kirby-button attentionLevel="1" (click)="confirm()">Godkend</button>
      </div>
    </kirby-modal-footer>
  `,
  styles: `
    .modal-title {
      display: flex;
      flex-direction: column;
      align-items: center;
      .muted {
        font-weight: var(--kirby-font-weight-normal);
      }
    }
    .content {
      display: flex;
      flex-direction: column;
      gap: var(--kirby-spacing-s);
      padding: var(--kirby-spacing-m);
    }
    // Tekst over kortet flugter med tekst og avatars i kortet (16px ind)
    .intro {
      margin: 0;
      padding: 0 var(--kirby-spacing-s);
    }
    .card-head {
      padding: var(--kirby-spacing-s) var(--kirby-spacing-s) var(--kirby-spacing-xs);
      border-bottom: 1px solid var(--kirby-color-border-base-quiet, #dadada);
      kirby-section-header {
        margin-inline: calc(-1 * var(--kirby-spacing-s));
      }
      p {
        margin: 0;
      }
    }
    .rows {
      padding-block: var(--kirby-spacing-xxs);
    }
    .muted {
      color: var(--kirby-text-color-semi-dark);
    }
    kirby-avatar {
      --kirby-avatar-color: var(--kirby-black);
      --kirby-avatar-background-color: var(--kirby-semi-light);
      &.warning {
        --kirby-avatar-background-color: var(--kirby-warning-tint);
      }
      &.danger {
        --kirby-avatar-background-color: var(--kirby-danger-tint);
      }
    }
    .footer {
      display: flex;
      justify-content: center;
      width: 100%;
    }
  `,
})
export class PayeeCheckSettingsModalComponent {
  private readonly modal = inject(ModalController);
  readonly props = inject<{ title: string; subtitle: string; settings: PayeeCheckSettings; before: PayeeCheckSettings }>(COMPONENT_PROPS);

  showHelp() {
    showPayeeCheckHelp(this.modal);
  }

  readonly actions = ACTIONS;
  readonly rows = [
    { key: 'tight', label: 'Tæt match', icon: 'person-warning', tone: 'warning' },
    { key: 'unavailable', label: 'Modtagertjek ikke muligt', icon: 'person-blocked', tone: 'neutral' },
    { key: 'none', label: 'Intet match', icon: 'person-close', tone: 'danger' },
  ] as const;

  readonly settings = signal<PayeeCheckSettings>({ ...this.props.settings });
  readonly active = signal(this.props.settings.active);

  set(key: 'tight' | 'unavailable' | 'none', value: MatchAction) {
    this.settings.update((s) => ({ ...s, [key]: value }));
  }

  confirm() {
    const result: PayeeCheckSettings = { ...this.settings(), active: this.active() };
    const done = () => this.modal.hideTopmost(result);
    const before = this.props.before;
    if (before.active && !result.active) {
      this.modal.showAlert(
        {
          title: 'Deaktiver tjek af beløbsmodtager',
          message:
            'Når du inaktiverer tjek af beløbsmodtager, bliver det angivne modtagernavn på betalinger i leverancer ikke længere tjekket. Enkeltbetalinger tjekkes dog fortsat.\n\nVær opmærksom på, at der kan være forøget risiko for, at beløbet ikke kommer frem til den modtager, du ønsker at overføre til på betalinger uden match i betalingsleverancer.',
          cancelBtn: 'Annuller',
          okBtn: { text: 'Deaktiver', isDestructive: true },
        },
        (ok) => ok && done(),
      );
    } else if (isLessSafe(before, result)) {
      this.modal.showAlert(
        {
          title: 'Bekræft automatisk godkendelse',
          message:
            'Du har aktiveret automatisk godkendelse af betalinger uden match mellem det angivne modtagernavn og ejeren af det angivne kontonummer.\n\nVær opmærksom på, at der kan være forøget risiko for, at beløbet ikke kommer frem til den modtager, du ønsker at overføre til på betalinger uden match.',
          cancelBtn: 'Annuller',
          okBtn: 'Bekræft',
        },
        (ok) => ok && done(),
      );
    } else {
      done();
    }
  }
}

export interface MitIdSummaryRow {
  label: string;
  value: string;
}

/** Stand-in for bankens godkendelsesside (MitID) efter ændring af indstillinger */
@Component({
  selector: 'app-mitid-approval',
  imports: [ToBodyDirective],
  template: `
    <div appToBody class="page">
      <div class="bank kirby-text-large-bold">Jyske Bank</div>
      <div class="cards">
        <section class="panel summary">
          <h2 class="kirby-text-normal-bold">Modtagertjek af leverancer</h2>
          <dl>
            @for (row of rows(); track row.label) {
              <dt class="kirby-text-small">{{ row.label }}</dt>
              <dd class="kirby-text-normal">{{ row.value }}</dd>
            }
          </dl>
        </section>
        <section class="panel mitid">
          <div class="mitid-inner">
            <div class="mitid-head kirby-text-small-bold">Godkend hos Jyske Bank <span class="logo">MitID</span></div>
            <h3 class="kirby-text-normal-bold">Scan QR-kode med MitID app</h3>
            <button type="button" class="qr" aria-label="Godkend med MitID (prototype)" (click)="approved.emit()">
              <svg viewBox="0 0 21 21" width="184" height="184" shape-rendering="crispEdges" aria-hidden="true">
                @for (c of cells; track $index) {
                  @if (c) {
                    <rect [attr.x]="$index % 21" [attr.y]="($index - ($index % 21)) / 21" width="1" height="1" fill="currentColor" />
                  }
                }
              </svg>
            </button>
            <div class="mitid-foot kirby-text-small-bold">
              <button type="button" (click)="cancelled.emit()">Afbryd</button>
              <button type="button">Hjælp</button>
            </div>
          </div>
        </section>
      </div>
      <!-- [OPEN POINT: Prototypen godkender, når der trykkes på QR-koden] -->
    </div>
  `,
  styles: `
    .page {
      position: fixed;
      inset: 0;
      z-index: 100000;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--kirby-spacing-xl);
      padding: var(--kirby-spacing-m);
      overflow: auto;
      background: var(--kirby-secondary-shade, var(--kirby-secondary)) url('/background-jyskebank.jpg') center / cover no-repeat;
      color: var(--kirby-black);
    }
    .bank {
      align-self: center;
      width: 100%;
      max-width: 1200px;
      color: var(--kirby-white);
    }
    .cards {
      display: flex;
      flex-wrap: wrap;
      gap: var(--kirby-spacing-s);
      width: 100%;
      max-width: 1200px;
    }
    .panel {
      background: var(--kirby-white);
      border-radius: 16px;
      padding: var(--kirby-spacing-l);
    }
    .summary {
      flex: 1 1 420px;
      min-height: 560px;
      h2 {
        margin: 0 0 var(--kirby-spacing-m);
      }
    }
    dl {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: var(--kirby-spacing-xs) var(--kirby-spacing-s);
      margin: 0;
    }
    dt {
      color: var(--kirby-text-color-semi-dark);
    }
    dd {
      margin: 0;
    }
    .mitid {
      display: flex;
      flex: 0 1 400px;
      padding: var(--kirby-spacing-xs);
    }
    .mitid-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--kirby-spacing-m);
      box-sizing: border-box;
      flex: 1;
      width: 100%;
      padding: var(--kirby-spacing-m);
      border: 1px solid var(--kirby-semi-light);
      border-radius: 8px;
    }
    .mitid-head {
      display: flex;
      justify-content: space-between;
      width: 100%;
      padding-bottom: var(--kirby-spacing-s);
      border-bottom: 1px solid var(--kirby-semi-light);
    }
    .logo {
      color: var(--kirby-primary);
    }
    h3 {
      margin: 0;
    }
    .qr {
      border: 0;
      background: none;
      padding: 0;
      color: var(--kirby-black);
      cursor: pointer;
    }
    .mitid-foot {
      display: flex;
      gap: var(--kirby-spacing-m);
      width: 100%;
      margin-top: auto;
      padding-top: var(--kirby-spacing-s);
      border-top: 1px solid var(--kirby-semi-light);
      button {
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        color: inherit;
        cursor: pointer;
      }
    }
  `,
})
export class MitIdApprovalComponent {
  readonly rows = input<MitIdSummaryRow[]>([]);
  readonly approved = output<void>();
  readonly cancelled = output<void>();
  // Fiktivt mønster – ikke en rigtig QR-kode
  readonly cells = Array.from({ length: 441 }, (_, i) => {
    const x = i % 21;
    const y = (i - x) / 21;
    const finder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    if (finder) {
      const fx = x > 12 ? x - 13 : x;
      const fy = y > 12 ? y - 13 : y;
      return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
    }
    return (Math.imul(x * 31 + y * 17 + 7, 2654435761) >>> 13) % 2 === 0;
  });
}
