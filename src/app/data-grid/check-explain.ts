import { ModalController } from '@kirbydesign/designsystem/modal';
import { PayeeCheckDialogComponent } from './payee-check-dialog';
import { RecipientCheck } from './payments';

/** Åbner forklaringen på et resultat af tjek af beløbsmodtager (bruges fra godkend-dialogerne) */
export function showCheckExplanation(modal: ModalController, check: RecipientCheck) {
  modal.showModal({
    component: PayeeCheckDialogComponent,
    flavor: 'modal',
    size: 'medium',
    customHeight: '520px',
    collapseTitle: false,
    componentProps: {
      payee: { number: '', name: '', registeredOwner: '', toAccount: '', amount: 0, recipientCheck: check },
      showNames: false,
      explain: true,
    },
  });
}
