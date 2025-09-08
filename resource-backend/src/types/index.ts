export type Widget = {
    id: string;
    name: string;
    description?: string;
    tags?: string[];
    createdAt: number;
    updatedAt: number;
};

export type Paginated<T> = {
    page: number;
    pageSize: number;
    total: number;
    items: T[];
};