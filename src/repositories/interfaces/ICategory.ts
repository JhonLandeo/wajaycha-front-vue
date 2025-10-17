export interface ICategory {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
}

export interface ICategoryContext {
    per_page: number;
    page: number;
}

export interface ICategoryStore {
    name: string;
    percentage: number;
    updated_at?: Date;
    created_at?: Date;
    id?: number;
}

