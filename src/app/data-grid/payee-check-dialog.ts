import { Component, inject } from '@angular/core';
import { ButtonComponent } from '@kirbydesign/designsystem/button';
import { CardComponent } from '@kirbydesign/designsystem/card';
import { IconComponent } from '@kirbydesign/designsystem/icon';
import { EmptyStateComponent } from '@kirbydesign/designsystem/empty-state';
import { FlagComponent } from '@kirbydesign/designsystem/flag';
import { ItemComponent } from '@kirbydesign/designsystem/item';
import { COMPONENT_PROPS, ModalController } from '@kirbydesign/designsystem/modal';
import { PageTitleComponent } from '@kirbydesign/designsystem/page';
import { showPayeeCheckHelp } from './payee-check-help';
import { CHECK_COLORS, CHECK_ICONS, CHECK_TEXTS, Payee, RecipientCheck } from './payments';

interface CheckCopy {
  flag: string;
  text: string;
}

// [OPEN POINT: teksterne til Intet match, Ikke muligt/Anden udbyder, Fravalgt og Match er hentet fra designbillederne; Ikke muligt bruger samme tekst som Anden udbyder]
const COPY: Record<RecipientCheck, CheckCopy> = {
  Match: {
    flag: 'Match',
    text: 'Det angivne modtagernavn matcher med ejeren på det angivne kontonummer',
  },
  'Tæt match': { flag: 'Tæt match', text: '' },
  'Intet match': {
    flag: 'Intet match',
    text: 'Det angivne modtagernavn matcher ikke med ejeren på det angivne kontonummer',
  },
  'Ikke muligt': {
    flag: 'Tjek af beløbsmodtager ikke muligt',
    text: 'Det er ikke muligt at tjekke modtagers oplysninger hos modtagers bank',
  },
  'Anden udbyder': {
    flag: 'Svar fra tjek af beløbsmodtager ikke tilgængeligt',
    text: 'Betalingen er oprettet hos en anden udbyder',
  },
  'Modtagertjek fravalgt': {
    flag: 'Tjek af beløbsmodtager fravalgt',
    text: 'Tjek af beløbsmodtager er fravalgt på betalingsleverancer',
  },
};

/** Modtagertjek for en enkelt lønmodtager. Navne vises kun, hvis brugeren har adgang til dem. */
@Component({
  selector: 'app-payee-check-dialog',
  imports: [ButtonComponent, CardComponent, IconComponent, EmptyStateComponent, FlagComponent, ItemComponent, PageTitleComponent],
  template: `
    <kirby-page-title>Tjek af beløbsmodtager</kirby-page-title>
    <article>
      <kirby-empty-state [iconName]="icon" [class]="color"></kirby-empty-state>
      <kirby-flag [themeColor]="color">{{ copy.flag }}</kirby-flag>
      @if (explain) {
        <div class="message"><p>{{ explainText }}</p></div>
      } @else {
      @if (payee.recipientCheck === 'Tæt match') {
        <div class="message">
          <p>
            Det angivne modtagernavn <strong>{{ showNames ? payee.name : payee.number }}</strong> matcher delvist med ejeren på det angivne kontonummer
          </p>
          @if (!showNames) {
            <p>Kontakt en medarbejder, som har adgang til gemte lønmodtagere for flere oplysninger.</p>
          }
        </div>
        @if (showNames) {
          <kirby-card variant="outlined" class="owner">
            <div class="owner-content">
              <div class="kirby-text-small label">Registreret kontoejer</div>
              <div>{{ payee.registeredOwner }}</div>
            </div>
          </kirby-card>
        }
      } @else {
        <div class="message">
          <p>{{ copy.text }}</p>
          @if (showsInput && !showNames) {
            <p>Kontakt en medarbejder, som har adgang til gemte lønmodtagere for flere oplysninger.</p>
          }
        </div>
        @if (showsInput) {
          <section>
            <kirby-card variant="outlined" class="card">
              <kirby-item>
                <span class="label">{{ showNames ? 'Modtagers navn' : 'Modtager' }}</span>
                <span slot="end">{{ showNames ? payee.name : payee.number }}</span>
              </kirby-item>
              <kirby-item>
                <span class="label">Konto</span>
                <span slot="end">{{ payee.toAccount }}</span>
              </kirby-item>
          </kirby-card>
          </section>
        }
      }

      }
      <button kirby-button attentionLevel="3" size="sm" (click)="showHelp()">
        <kirby-icon name="help-decoration"></kirby-icon>
        Læs mere
      </button>
    </article>
  `,
  styles: `
    article {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: var(--kirby-spacing-m);
      text-align: center;
    }
    kirby-flag {
      margin-top: 0;
    }
    .message {
      display: flex;
      flex-direction: column;
      gap: var(--kirby-spacing-s);
      margin-top: var(--kirby-spacing-s);
    }
    .owner,
    section {
      margin-top: var(--kirby-spacing-m);
    }
    article > button {
      margin-top: var(--kirby-spacing-m);
    }
    p {
      margin: 0;
    }
    .owner {
      align-self: stretch;
      text-align: left;
    }
    .owner-content {
      padding: var(--kirby-spacing-xs) var(--kirby-spacing-s);
    }
    section {
      align-self: stretch;
      text-align: left;
    }
    .card kirby-item:not(:last-child) {
      border-bottom: 1px solid var(--kirby-color-border-base-quiet, #dadada);
    }
    section > .label {
      margin-top: 0;
    }
    .label {
      color: var(--kirby-text-color-semi-dark);
    }
    .card {
      display: block;
      margin-top: var(--kirby-spacing-xs);
      --kirby-card-padding: 0;
      background-color: transparent;
    }
    .card kirby-item {
      --kirby-item-background-color: transparent;
      background-color: transparent;
    }
    .card ::ng-deep ion-item {
      --background: transparent;
      --ion-item-background: transparent;
    }
    .card,
    .card ::ng-deep * {
      background-color: transparent;
    }
  `,
})
export class PayeeCheckDialogComponent {
  private readonly modal = inject(ModalController);
  private readonly props = inject<{ payee: Payee; showNames: boolean; isPayee?: boolean; explain?: boolean }>(COMPONENT_PROPS);
  readonly payee = this.props.payee;
  readonly showNames = this.props.showNames;
  readonly isPayee = this.props.isPayee ?? true;
  readonly explain = this.props.explain ?? false;
  readonly explainText = CHECK_TEXTS[this.props.payee.recipientCheck];
  readonly copy = COPY[this.payee.recipientCheck];
  readonly icon = CHECK_ICONS[this.payee.recipientCheck];
  readonly color = CHECK_COLORS[this.payee.recipientCheck];
  readonly showsInput = this.payee.recipientCheck === 'Intet match';

  showHelp() {
    showPayeeCheckHelp(this.modal);
  }

  close(result?: boolean) {
    this.modal.hideTopmost(result);
  }
}
