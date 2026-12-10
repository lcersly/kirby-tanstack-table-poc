import { Injectable, computed, signal } from '@angular/core';

export type ColumnKey =
  | 'date'
  | 'recipient'
  | 'amount'
  | 'currency'
  | 'type'
  | 'subtype'
  | 'toAccount'
  | 'fromAccount'
  | 'accountOwner'
  | 'reference'
  | 'attachments'
  | 'status'
  | 'recipientCheck';

export interface ColumnDef {
  key: ColumnKey;
  label: string;
  /** Flertal med småt, bruges i navnet på gemte filtre */
  plural: string;
  align?: 'right';
  /** Lavere tal = vigtigere. Bruges, når kolonner skjules ved pladsmangel. */
  priority: number;
  /** Cirka bredde i px. Bruges, når kolonner skjules ved pladsmangel. */
  width: number;
  /** Kolonnen har ingen synlig overskrift (kun for skærmlæsere) og ingen kolonnemenu. */
  hideLabel?: boolean;
  /** Kolonnen skjules aldrig ved pladsmangel og kan ikke fravælges af brugeren. */
  noHide?: boolean;
  /** Bestemmer teksten på sorteringsmulighederne. Standard er tekst. */
  kind?: 'text' | 'number' | 'date';
  /** Hvordan kolonnen filtreres. Standard er valg af enkelte værdier. */
  filter?: 'values' | 'number' | 'text' | 'date';
}

/** Retningen, kolonnen sorteres i første gang. Datoer starter med de nyeste. */
export function defaultDirection(col: Pick<ColumnDef, 'kind'>): 'asc' | 'desc' {
  return col.kind === 'date' ? 'desc' : 'asc';
}

export const COLUMNS: ColumnDef[] = [
  { key: 'date', label: 'Dato', plural: 'datoer', priority: 1, width: 110, noHide: true, kind: 'date', filter: 'date' },
  { key: 'recipient', label: 'Modtager', plural: 'modtagere', priority: 0, width: 240, noHide: true, filter: 'text' },
  { key: 'status', label: 'Status', plural: 'statusser', priority: 3, width: 200 },
  { key: 'recipientCheck', label: 'Modtagertjek', plural: 'modtagertjek', priority: 6, width: 170 },
  { key: 'type', label: 'Betalingstype', plural: 'betalingstyper', priority: 5, width: 140 },
  { key: 'subtype', label: 'Undertype', plural: 'undertyper', priority: 8, width: 130 },
  { key: 'toAccount', label: 'Til konto', plural: 'til konti', priority: 9, width: 190, filter: 'text' },
  { key: 'fromAccount', label: 'Fra konto', plural: 'fra konti', priority: 10, width: 160 },
  { key: 'accountOwner', label: 'Kontoejer', plural: 'kontoejere', priority: 12, width: 200 },
  { key: 'reference', label: 'Bilagsreference', plural: 'bilagsreferencer', priority: 11, width: 150, filter: 'text' },
  { key: 'amount', label: 'Beløb', plural: 'beløb', align: 'right', priority: 2, width: 120, noHide: true, kind: 'number', filter: 'number' },
  { key: 'currency', label: 'Valuta', plural: 'valutaer', priority: 7, width: 80 },
  { key: 'attachments', label: 'Note', plural: 'noter', priority: 4, width: 56, hideLabel: true },
];

export type Density = 'compact' | 'standard' | 'spacious';
export type TextHandling = 'truncate' | 'wrap';
export type PinnedColumns = 'none' | 'left' | 'both';
export type StatusStyle = 'flag' | 'text';
export type NoActionStatusStyle = 'text' | 'outline';
export type ActionsForce = 'auto' | 'icon' | 'full';
export type CheckStyle = 'flag' | 'avatar';
export type DetailMode = 'none' | 'modal' | 'side-modal' | 'side-nonmodal' | 'side-full' | 'inline' | 'page';
export type Container = 'canvas' | 'card' | 'stroked-card';
export type DeliveryCard = 'outlined' | 'elevated';
export type CheckboxSize = 'md' | 'xs';
export type CurrencyStyle = 'flag' | 'code';
export type LoadingMode = 'all' | 'paging' | 'lazy' | 'virtual';
export type ColumnOverflow = 'scroll' | 'hide';

export type Dataset = 'payments' | 'transactions' | 'empty' | 'error';

export interface TableConfig {
  /** Hvilke data tabellen viser. */
  dataset: Dataset;
  density: Density;
  textHandling: TextHandling;
  pinned: PinnedColumns;
  stickyHeader: boolean;
  zebra: boolean;
  /** Lodrette skillelinjer mellem kolonner. */
  columnDividers: boolean;
  /** Om brugeren kan markere en eller flere celler (og kopiere dem som tabel). */
  cellSelection: boolean;
  /** Bilagsreference og Til konto kan redigeres direkte i tabellen. */
  inlineEdit: boolean;
  /** true = handlinger ligger altid i en overflow-menu. false = knapperne tilpasser sig pladsen. */
  actionsOverflow: boolean;
  statusStyle: StatusStyle;
  noActionStatusStyle: NoActionStatusStyle;
  actionsForce: ActionsForce;
  checkStyle: CheckStyle;
  currencyStyle: CurrencyStyle;
  checkboxSize: CheckboxSize;
  cardsOnSmallScreens: boolean;
  detailMode: DetailMode;
  container: Container;
  columnOverflow: ColumnOverflow;
  /** Hvordan rækkerne hentes og vises. */
  loading: LoadingMode;
  visibleColumns: ColumnKey[];
  /** Brugeren kan selv vælge, hvilke kolonner der vises. */
  userColumnChoice: boolean;
  /** Brugeren må justere kolonnernes bredde. */
  userColumnWidth: boolean;
  /** Brugeren må flytte rundt på kolonnerne. */
  userColumnReorder: boolean;
  /** Brugeren må ændre rækkehøjde. */
  userDensity: boolean;
  /** Brugeren må til- og fravælge zebrastriber. */
  userZebra: boolean;
  /** Brugeren må til- og fravælge kolonnelinjer. */
  userDividers: boolean;
  /** Brugeren må til- og fravælge horisontal rulning. */
  userScroll: boolean;
  /** Funktioner i tabellen. Slås de fra, vises de ikke. */
  featureSelect: boolean;
  featureQuick: boolean;
  featureSearch: boolean;
  featureSettings: boolean;
  featureShare: boolean;
  featureSort: boolean;
  featureFilter: boolean;
  featureRowActions: boolean;
  /** Brugeren må se lønmodtageres navne. Ellers vises kun løbenummer. */
  showPayeeNames: boolean;
  /** Vis betalinger, hvor modtagers bank ikke understøtter modtagertjek (Anden udbyder). */
  showOtherProvider: boolean;
  /** Begræns tabellen til 792 px og centrér den midt på siden */
  limitWidth: boolean;
  /** Hvordan leverancekortene vises. */
  deliveryCard: DeliveryCard;
}

/** Brugerens egne valg, som ligger oven på udviklerindstillingerne */
export interface UserOverrides {
  density?: Density;
  zebra?: boolean;
  columnDividers?: boolean;
  columnOverflow?: ColumnOverflow;
}

export const DEFAULT_CONFIG: TableConfig = {
  dataset: 'payments',
  density: 'standard',
  textHandling: 'truncate',
  pinned: 'both',
  stickyHeader: true,
  zebra: false,
  columnDividers: true,
  cellSelection: true,
  inlineEdit: true,
  actionsOverflow: true,
  statusStyle: 'flag',
  noActionStatusStyle: 'text',
  actionsForce: 'auto',
  checkStyle: 'avatar',
  currencyStyle: 'flag',
  checkboxSize: 'xs',
  cardsOnSmallScreens: true,
  detailMode: 'inline',
  container: 'card',
  columnOverflow: 'hide',
  loading: 'all',
  visibleColumns: COLUMNS.map((c) => c.key),
  userColumnChoice: true,
  userColumnWidth: true,
  userColumnReorder: true,
  userDensity: true,
  userZebra: true,
  userDividers: true,
  userScroll: true,
  featureSelect: true,
  featureQuick: true,
  featureSearch: true,
  featureSettings: true,
  featureShare: true,
  featureSort: true,
  featureFilter: true,
  featureRowActions: true,
  showPayeeNames: false,
  showOtherProvider: false,
  limitWidth: false,
  deliveryCard: 'elevated',
};

export type PresetId = 'simple' | 'complex' | 'mvp';

/** Hurtigvalg i udviklerindstillingerne. De ændrer kun det, der er nævnt her. */
export const PRESETS: Record<PresetId, Partial<TableConfig>> = {
  simple: {
    container: 'card',
    detailMode: 'modal',
    pinned: 'none',
    columnOverflow: 'hide',
    columnDividers: false,
    zebra: false,
    featureSelect: false,
    featureQuick: false,
    featureSearch: false,
    featureSettings: false,
    featureShare: false,
    featureSort: false,
    featureFilter: false,
    featureRowActions: false,
    userColumnChoice: false,
    userColumnWidth: false,
    userColumnReorder: false,
    userDensity: false,
    userZebra: false,
    userDividers: false,
    userScroll: false,
  },
  mvp: {
    showPayeeNames: true,
    container: 'card',
    detailMode: 'side-full',
    cellSelection: false,
    inlineEdit: true,
    density: 'standard',
    cardsOnSmallScreens: true,
    zebra: false,
    columnDividers: false,
    featureSelect: true,
    featureQuick: true,
    featureSearch: true,
    featureSettings: true,
    featureShare: true,
    featureSort: true,
    featureFilter: true,
    featureRowActions: true,
    userColumnChoice: true,
    userColumnWidth: false,
    userColumnReorder: false,
    userDensity: true,
    userZebra: true,
    userDividers: true,
    userScroll: false,
  },
  complex: {
    cellSelection: true,
    inlineEdit: true,
    container: 'canvas',
    pinned: 'both',
    columnOverflow: 'hide',
    columnDividers: true,
    zebra: true,
    featureSelect: true,
    featureQuick: true,
    featureSearch: true,
    featureSettings: true,
    featureShare: true,
    featureSort: true,
    featureFilter: true,
    featureRowActions: true,
    userColumnChoice: true,
    userColumnWidth: true,
    userColumnReorder: true,
    userDensity: true,
    userZebra: true,
    userDividers: true,
    userScroll: true,
  },
};

@Injectable({ providedIn: 'root' })
export class TableConfigService {
  // Starter som konfigurationen "Avanceret"
  readonly config = signal<TableConfig>({ ...DEFAULT_CONFIG, ...PRESETS.mvp, visibleColumns: [...DEFAULT_CONFIG.visibleColumns] });

  /** Brugerens valg og kolonnebredder. Gælder kun for det, udvikleren har givet brugeren lov til */
  readonly overrides = signal<UserOverrides>({});
  readonly userWidths = signal<Partial<Record<ColumnKey, number>>>({});

  /** Det, tabellen faktisk vises med: udviklerindstillinger + brugerens tilladte valg */
  readonly effective = computed<TableConfig>(() => {
    const c = this.config();
    // Uden Indstillinger-knappen har brugeren ingen egne valg
    const o = c.featureSettings ? this.overrides() : {};
    return {
      ...c,
      density: c.userDensity && o.density ? o.density : c.density,
      zebra: c.userZebra && o.zebra !== undefined ? o.zebra : c.zebra,
      columnDividers: c.userDividers && o.columnDividers !== undefined ? o.columnDividers : c.columnDividers,
      columnOverflow: c.userScroll && o.columnOverflow ? o.columnOverflow : c.columnOverflow,
    };
  });

  setOverride<K extends keyof UserOverrides>(key: K, value: UserOverrides[K]) {
    this.overrides.update((o) => ({ ...o, [key]: value }));
  }

  setUserWidth(key: ColumnKey, width: number | null) {
    this.userWidths.update((w) => {
      const copy = { ...w };
      if (width === null) delete copy[key];
      else copy[key] = Math.max(60, Math.round(width));
      return copy;
    });
  }

  applyPreset(id: PresetId) {
    this.overrides.set({});
    this.userWidths.set({});
    this.config.update((c) => ({ ...c, ...PRESETS[id], visibleColumns: [...c.visibleColumns] }));
  }

  resetUserView() {
    this.overrides.set({});
    this.userWidths.set({});
    this.resetColumns();
  }

  set<K extends keyof TableConfig>(key: K, value: TableConfig[K]) {
    // Udviklerens valg skal slå igennem, også selvom brugeren allerede har valgt noget
    if (key === 'density' || key === 'zebra' || key === 'columnDividers' || key === 'columnOverflow') {
      this.overrides.update((o) => {
        const rest = { ...o };
        delete rest[key as keyof typeof rest];
        return rest;
      });
    }
    this.config.update((c) => ({ ...c, [key]: value }));
  }

  toggleColumn(key: ColumnKey, visible: boolean) {
    this.config.update((c) => {
      const rest = c.visibleColumns.filter((k) => k !== key);
      if (!visible) return { ...c, visibleColumns: rest };
      // Ny kolonne placeres foran den første, der står efter den i standardrækkefølgen
      const rank = (k: ColumnKey) => COLUMNS.findIndex((col) => col.key === k);
      const at = rest.findIndex((k) => rank(k) > rank(key));
      rest.splice(at < 0 ? rest.length : at, 0, key);
      return { ...c, visibleColumns: rest };
    });
  }

  /** Flytter en kolonne til den plads, hvor målkolonnen står nu. */
  moveColumn(key: ColumnKey, target: ColumnKey) {
    this.config.update((c) => {
      const list = c.visibleColumns.filter((k) => k !== key);
      const to = c.visibleColumns.indexOf(target);
      const from = c.visibleColumns.indexOf(key);
      if (from < 0 || to < 0 || key === target) return c;
      list.splice(to, 0, key);
      return { ...c, visibleColumns: list };
    });
  }

  resetColumns() {
    this.config.update((c) => ({ ...c, visibleColumns: [...DEFAULT_CONFIG.visibleColumns] }));
  }

  reset() {
    this.overrides.set({});
    this.userWidths.set({});
    this.config.set({ ...DEFAULT_CONFIG, visibleColumns: [...DEFAULT_CONFIG.visibleColumns] });
  }
}
