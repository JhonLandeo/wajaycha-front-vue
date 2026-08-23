/**
 * The four values `App\Enums\ImportStatus` can take. There is no `error` and no
 * `canceled`: `ImportTransactionView` used to colour both, so a failed import
 * matched nothing and rendered in the default grey.
 */
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

/**
 * Exactly what `ImportController::index` puts on the wire — no more, no less.
 *
 * Worth knowing what is NOT here: `imports.error_message` is written on every
 * failure (5 of 5 rows in the database carry one) and the endpoint does not
 * send it, so the client cannot say why an import failed. Fixing that is a
 * backend change.
 */
export interface IImport {
  id: number;
  name: string;
  financial_entity: string | null;
  payment_service: string | null;
  url: string;
  /** `Y-m-d H:i:s`, already formatted by the API. */
  created_at: string;
  status: ImportStatus;
  status_label: string;
  extension: string;
}
