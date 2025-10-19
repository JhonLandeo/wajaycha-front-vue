export interface IParetoClassification {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
}

export interface IParetoClassificationContext {
    per_page: number;
    page: number;
}

export interface IParetoClassificationStore {
    name: string;
    percentage: number;
    updated_at?: Date;
    created_at?: Date;
    id?: number;
}

