import { Component } from '@angular/core';
import { AvatarComponent } from '@kirbydesign/designsystem/avatar';
import { CardComponent } from '@kirbydesign/designsystem/card';
import { IconComponent } from '@kirbydesign/designsystem/icon';
import { ItemComponent } from '@kirbydesign/designsystem/item';
import { ModalController } from '@kirbydesign/designsystem/modal';
import { PageTitleComponent } from '@kirbydesign/designsystem/page';
import { SectionHeaderComponent } from '@kirbydesign/designsystem/section-header';

/** Åbner hjælpen til tjek af beløbsmodtager ovenpå det indhold, brugeren allerede har åbent */
export function showPayeeCheckHelp(modal: ModalController) {
  modal.showModal({
    component: PayeeCheckHelpComponent,
    flavor: 'modal',
    size: 'large',
    customHeight: '780px',
  });
}

interface ResultRow {
  icon: string;
  tone: string;
  title: string;
  text: string;
}

@Component({
  selector: 'app-payee-check-help',
  imports: [AvatarComponent, CardComponent, IconComponent, ItemComponent, PageTitleComponent, SectionHeaderComponent],
  template: `
    <kirby-page-title>Tjek af beløbsmodtager</kirby-page-title>
    <div class="content">
      <section>
        <kirby-section-header><h3 heading>Hvad er tjek af beløbsmodtager?</h3></kirby-section-header>
        <p class="kirby-text-normal">
          Inden du godkender en betalingstransaktion i euro omfattet af forordningen om strakskreditoverførsler i euro, stiller banken et tjek af
          beløbsmodtager til rådighed. Det hjælper dig med at vurdere, om det angivne navn på beløbsmodtageren stemmer overens med ejeren på det
          angivne kontonummer (IBAN). Banken viser resultatet, før du godkender betalingen, og oplyser dig, hvis tjek ikke kan gennemføres.
        </p>
      </section>

      <section>
        <kirby-section-header><h3 heading>Resultat</h3></kirby-section-header>
        <p class="kirby-text-normal">Ved tjek af beløbsmodtager kan du modtage følgende svar</p>
        <kirby-card>
          @for (row of rows; track row.title) {
            <kirby-item>
              <kirby-avatar slot="start" size="xs" [class]="row.tone"><kirby-icon [name]="row.icon"></kirby-icon></kirby-avatar>
              <div>
                <div class="kirby-text-normal">{{ row.title }}</div>
                <div class="kirby-text-small muted">{{ row.text }}</div>
              </div>
            </kirby-item>
          }
        </kirby-card>
      </section>

      <section>
        <kirby-section-header><h3 heading>Hvad skal jeg gøre, hvis der ikke er match?</h3></kirby-section-header>
        <p class="kirby-text-normal">
          Hvis oplysningerne kun delvist stemmer overens, anbefaler banken, at du kontrollerer betalingsoplysningerne igen og sikrer dig, at du
          overfører til den rigtige konto.<br />
          Stemmer oplysningerne ikke overens, eller er det ikke muligt at gennemføre tjekket, skal du være særligt opmærksom, når du tager stilling
          til, om du vil gennemføre betalingen. I disse tilfælde kan der være forøget risiko for, at beløbet ikke kommer frem til den modtager, du
          ønsker at overføre til.
        </p>
        <p class="kirby-text-normal">
          Hvis du godkender betalingen, gennemfører banken betalingen på grundlag af det angivne kontonummer (IBAN). Når banken har stillet tjek til
          rådighed og vist dig resultatet, før du godkender betalingen, hæfter du selv for betalingen, hvis du vælger at gennemføre den. Banken kan
          dog have et ansvar, hvis banken ikke stiller tjek af beløbsmodtager til rådighed i de tilfælde, hvor banken er forpligtet til det, og dette
          resulterer i en mangelfuld gennemførelse af betalingen.
        </p>
        <p class="kirby-text-normal">
          Tjekket kan ikke gennemføres i alle tilfælde, herunder hvis beløbsmodtagerens pengeinstitut ikke understøtter det, eller hvis det i øvrigt
          ikke er muligt at gennemføre kontrollen.
        </p>
      </section>
    </div>
  `,
  styles: `
    .content {
      display: flex;
      flex-direction: column;
      gap: var(--kirby-spacing-m);
      padding: var(--kirby-spacing-m);
    }
    p {
      margin: 0 0 var(--kirby-spacing-s);
      padding-inline: var(--kirby-spacing-s);
    }
    kirby-card {
      display: block;
      margin-top: var(--kirby-spacing-s);
      --kirby-card-padding: 0;
    }
    .muted {
      color: var(--kirby-text-color-semi-dark);
    }
    kirby-avatar {
      --kirby-avatar-color: var(--kirby-black);
      --kirby-avatar-background-color: var(--kirby-semi-light);
      &.success {
        --kirby-avatar-background-color: var(--kirby-success-tint);
      }
      &.warning {
        --kirby-avatar-background-color: var(--kirby-warning-tint);
      }
      &.danger {
        --kirby-avatar-background-color: var(--kirby-danger-tint);
      }
    }
  `,
})
export class PayeeCheckHelpComponent {
  readonly rows: ResultRow[] = [
    { icon: 'person-check', tone: 'success', title: 'Match', text: 'Angivet modtagernavn stemmer overens med registreret kontoejer' },
    { icon: 'person-warning', tone: 'warning', title: 'Tæt match', text: 'Angivet modtagernavn stemmer delvist overens med registreret kontoejer' },
    { icon: 'person-close', tone: 'danger', title: 'Intet match', text: 'Angivet modtagernavn stemmer ikke overens med registreret kontoejer' },
    { icon: 'person-blocked', tone: '', title: 'Tjek af modtager ikke muligt', text: 'Det ikke er muligt at gennemføre tjek af beløbsmodtager' },
  ];
}
