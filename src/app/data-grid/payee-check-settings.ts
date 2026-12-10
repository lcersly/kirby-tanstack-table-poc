import { Component, inject, signal } from '@angular/core';
import { ButtonComponent } from '@kirbydesign/designsystem/button';
import { CardComponent } from '@kirbydesign/designsystem/card';
import { FlagComponent } from '@kirbydesign/designsystem/flag';
import { IconComponent } from '@kirbydesign/designsystem/icon';
import { ItemComponent, LabelComponent } from '@kirbydesign/designsystem/item';
import { ListComponent, ListItemTemplateDirective } from '@kirbydesign/designsystem/list';
import { ModalController } from '@kirbydesign/designsystem/modal';
import { ToastController } from '@kirbydesign/designsystem/toast';
import { SectionHeaderComponent } from '@kirbydesign/designsystem/section-header';
import {
  DEFAULT_SETTINGS,
  isLessSafe,
  MitIdApprovalComponent,
  MitIdSummaryRow,
  PayeeCheckSettings,
  PayeeCheckSettingsModalComponent,
} from './payee-check-settings-dialogs';

interface Delivery {
  name: string;
  settings: PayeeCheckSettings;
}

interface DeliveryGroup {
  company: string;
  system: string;
  deliveries: Delivery[];
}

/** Administration > Tjek af beløbsmodtager: oversigt over leverancer og om tjekket er aktiveret */
@Component({
  selector: 'app-payee-check-settings',
  imports: [
    ButtonComponent,
    CardComponent,
    FlagComponent,
    IconComponent,
    ItemComponent,
    LabelComponent,
    ListComponent,
    ListItemTemplateDirective,
    MitIdApprovalComponent,
    SectionHeaderComponent,
  ],
  template: `
    @for (group of groups(); track group.system) {
      <section>
        <kirby-section-header>
          <kirby-label>
            <h3 heading>{{ group.company }}</h3>
            <p label>{{ group.system }}</p>
          </kirby-label>
          @if ($first) {
            <button kirby-button slot="end" attentionLevel="2" size="sm" (click)="editAll(group)">
              <kirby-icon name="adjust"></kirby-icon>
              Indstil alle
            </button>
          }
        </kirby-section-header>
                <kirby-card class="deliveries">
          <kirby-list [items]="group.deliveries" [showDivider]="true">
            <ng-template kirbyListItemTemplate let-delivery>
              <kirby-item [selectable]="true" disclosure="arrow-more" (click)="editDelivery(group, delivery)">
                <div class="row">
                  <span class="kirby-text-normal">{{ delivery.name }}</span>
                  <kirby-flag [themeColor]="delivery.settings.active ? 'success' : 'semi-light'">
                    {{ delivery.settings.active ? 'Aktiveret' : 'Inaktiveret' }}
                  </kirby-flag>
                </div>
              </kirby-item>
            </ng-template>
          </kirby-list>
        </kirby-card>
      </section>
    }
    @if (pending(); as p) {
      <app-mitid-approval [rows]="p.rows" (approved)="approve()" (cancelled)="pending.set(null)"></app-mitid-approval>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    section {
      margin-bottom: var(--kirby-spacing-l);
    }
    kirby-section-header {
      display: block;
      padding-bottom: var(--kirby-spacing-xxs);
    }
    .deliveries {
      padding: 0;
      overflow: hidden;
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--kirby-spacing-s);
      width: 100%;
    }
  `,
})
export class PayeeCheckSettingsComponent {
  private readonly modal = inject(ModalController);
  private readonly toast = inject(ToastController);

  readonly groups = signal<DeliveryGroup[]>([
    {
      company: 'Kaffekatten ApS',
      system: 'Bank Connect',
      deliveries: [1, 2, 3, 4, 5].map((n) => ({ name: `Postkasse ${n}`, settings: { ...DEFAULT_SETTINGS } })),
    },
    {
      company: 'Kaffekatten ApS',
      system: 'KMD',
      deliveries: [{ name: 'Løn', settings: { ...DEFAULT_SETTINGS, active: false } }],
    },
  ]);

  readonly pending = signal<{ apply: () => void; rows: MitIdSummaryRow[] } | null>(null);

  editDelivery(group: DeliveryGroup, delivery: Delivery) {
    this.open(group.company, `${group.system} · ${delivery.name}`, delivery.settings, delivery.settings, (result) =>
      this.submit(result, [delivery], () => this.applySettings(group, result, delivery), [
        ...this.summary(group, delivery.name, result),
      ]),
    );
  }

  editAll(group: DeliveryGroup) {
    const current = group.deliveries[0].settings;
    // Sammenlignes med den mindst sikre postkasse, så alle ændringer til mindre sikkert fanges
    const before = group.deliveries.map((d) => d.settings).find((x) => !x.active || x.none === 'Godkend automatisk') ?? current;
    this.open(group.company, `${group.system} · Alle postkasser`, current, before, (result) =>
      this.submit(result, group.deliveries, () => this.applySettings(group, result), [
        ...this.summary(group, 'Alle postkasser', result),
      ]),
    );
  }

  // Kun ændringer til mindre sikkert kræver godkendelse med MitID
  private submit(result: PayeeCheckSettings, targets: Delivery[], apply: () => void, rows: MitIdSummaryRow[]) {
    if (targets.some((d) => isLessSafe(d.settings, result))) {
      this.pending.set({ apply, rows });
    } else {
      this.finish(apply);
    }
  }

  private finish(apply: () => void) {
    apply();
    this.toast.showToast({ message: 'Tjek af beløbsmodtager opdateret', messageType: 'success', durationInMs: 4000 });
  }

  private open(title: string, subtitle: string, settings: PayeeCheckSettings, before: PayeeCheckSettings, done: (result: PayeeCheckSettings) => void) {
    this.modal.showModal(
      {
        component: PayeeCheckSettingsModalComponent,
        flavor: 'modal',
        size: 'medium',
        customHeight: '780px',
        componentProps: { title, subtitle, settings: { ...settings }, before: { ...before } },
      },
      (result?: PayeeCheckSettings) => result && done(result),
    );
  }

  private summary(group: DeliveryGroup, mailbox: string, s: PayeeCheckSettings): MitIdSummaryRow[] {
    return [
      { label: 'Kanal', value: group.company },
      { label: 'Integration', value: group.system },
      { label: 'Postkasse', value: mailbox },
      { label: 'Tjek af beløbsmodtager', value: s.active ? 'Aktiveret' : 'Inaktiveret' },
      ...(s.active
        ? [
            { label: 'Match', value: 'Godkend automatisk' },
            { label: 'Tæt match', value: s.tight },
            { label: 'Ikke muligt', value: s.unavailable },
            { label: 'Intet match', value: s.none },
          ]
        : []),
    ];
  }

  approve() {
    const p = this.pending();
    this.pending.set(null);
    if (p) this.finish(p.apply);
  }

  private applySettings(group: DeliveryGroup, settings: PayeeCheckSettings, only?: Delivery) {
    this.groups.update((list) =>
      list.map((g) =>
        g.system !== group.system
          ? g
          : {
              ...g,
              deliveries: g.deliveries.map((d) =>
                !only || d.name === only.name ? { ...d, settings: { ...settings } } : d,
              ),
            },
      ),
    );
  }
}
