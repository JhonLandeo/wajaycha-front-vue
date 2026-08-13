/**
 * Shapes of GET /reconciliation-candidates and its two resolution endpoints.
 *
 * Mirrors the API verbatim, snake_case included: the relationship with the
 * backend is conformist, so any adaptation happens at the repository boundary
 * and nowhere else.
 */

/** One side of a suspected duplicate. */
export interface IReconciliationMovement {
    id: number;
    /** The API sends `numeric(10,2)` as a string. Never parse it for display. */
    amount: string;
    /** `income` | `expense`. */
    type_transaction: string;
    date_operation: string;
    /** `capture`, `import_app`, `import_statement`, `manual`. */
    source_type: string;
    /** The resolved Detail. The two sides rarely agree — that is the whole problem. */
    description: string | null;
    message: string | null;
}

/**
 * A pair the system suspects is one real movement.
 *
 * `transaction` is the row that arrived last and raised the suspicion;
 * `candidate` is the one already stored. Neither is authoritative here — the API
 * decides which survives on confirmation, by provenance.
 */
export interface IReconciliationCandidate {
    id: number;
    detected_at?: string | null;
    /** Only on the auto-merged listing: when the system decided. */
    resolved_at?: string | null;
    transaction: IReconciliationMovement;
    candidate: IReconciliationMovement;
}

export interface IReconciliationCandidateList {
    data: IReconciliationCandidate[];
}
