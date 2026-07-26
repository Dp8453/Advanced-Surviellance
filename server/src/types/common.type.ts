export type UserRole = 'admin' | 'operator';

export type VideoStatus = 'pending' | 'uploading' | 'extracting' | 'analyzing' | 'completed' | 'failed';

export type GenderEstimate = 'male' | 'female' | 'unknown';

export type ShirtType = 'T-shirt' | 'jacket' | 'hoodie' | 'shirt' | 'polo' | 'sweater' | 'unknown' | string;

export type ShirtColor = 'red' | 'blue' | 'green' | 'black' | 'white' | 'yellow' | 'grey' | 'brown' | 'unknown' | string;

export type PantsType = 'jeans' | 'trousers' | 'shorts' | 'skirt' | 'unknown' | string;

export type PantsColor = 'blue' | 'black' | 'grey' | 'white' | 'unknown' | string;

export interface PaginationMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}
