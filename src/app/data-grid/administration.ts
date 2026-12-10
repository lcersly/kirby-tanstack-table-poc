import { Component, output } from '@angular/core';
import { CardComponent } from '@kirbydesign/designsystem/card';
import { ItemComponent } from '@kirbydesign/designsystem/item';
import { ListComponent, ListItemTemplateDirective } from '@kirbydesign/designsystem/list';
import { SectionHeaderComponent } from '@kirbydesign/designsystem/section-header';

interface AdminLink {
  title: string;
  description: string;
  target?: 'payee-check-settings';
}

interface AdminSection {
  title: string;
  links: AdminLink[];
}

/** Administration: oversigt over, hvad virksomhedens administrator kan indstille */
@Component({
  selector: 'app-administration',
  imports: [CardComponent, ItemComponent, ListComponent, ListItemTemplateDirective, SectionHeaderComponent],
  template: `
    @for (section of sections; track section.title) {
      <section>
        <kirby-section-header><h4 heading>{{ section.title }}</h4></kirby-section-header>
        <!-- [OPEN POINT: Siderne bag punkterne er ikke lavet endnu] -->
        <kirby-card class="links">
          <kirby-list [items]="section.links" [showDivider]="true">
            <ng-template kirbyListItemTemplate let-link>
              <kirby-item [selectable]="true" disclosure="arrow-more" (click)="link.target && open.emit(link.target)">
                <div class="link-text">
                  <div class="kirby-text-normal">{{ link.title }}</div>
                  <div class="kirby-text-small description">{{ link.description }}</div>
                </div>
              </kirby-item>
            </ng-template>
          </kirby-list>
        </kirby-card>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    section {
      margin-bottom: var(--kirby-spacing-l);
    }
    .links {
      padding: 0;
      overflow: hidden;
    }
    .description {
      color: var(--kirby-semi-dark);
    }
  `,
})
export class AdministrationComponent {
  readonly open = output<'payee-check-settings'>();

  readonly sections: AdminSection[] = [
    {
      title: 'Brugere',
      links: [
        { title: 'Personer', description: 'Administrer roller, adgange og kontaktoplysninger' },
        { title: 'Opret bruger', description: 'Opret en bruger til netbanken' },
      ],
    },
    {
      title: 'Adgange',
      links: [
        { title: 'Fuldmagter', description: 'Giv brugere adgang til virksomhedens konti' },
        { title: 'Administrer adgange', description: 'Administrer virksomhedens adgangsprofiler' },
        { title: 'Rettigheder til Cash Pool og GLM', description: 'Giv brugere rettigheder til at forespørge og registrere' },
        { title: 'Adgang til tredjepartsdata', description: 'Administrer tredjeparts engagementer' },
      ],
    },
    {
      title: 'Leverancer',
      links: [{ title: 'Tjek af beløbsmodtager', description: 'Indstil tjek af beløbsmodtager for betalingsleverancer', target: 'payee-check-settings' }],
    },
  ];
}
