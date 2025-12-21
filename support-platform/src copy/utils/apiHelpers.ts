export type FilterFn =
    | 'between'
    | 'betweenInclusive'
    | 'contains'
    | 'empty'
    | 'endsWith'
    | 'equals'
    | 'fuzzy'
    | 'greaterThan'
    | 'greaterThanOrEqualTo'
    | 'lessThan'
    | 'lessThanOrEqualTo'
    | 'notEmpty'
    | 'notEquals'
    | 'startsWith'
    | 'includesString'
    | 'includesStringSensitive'
    | 'equalsString'
    | 'arrIncludes'
    | 'arrIncludesAll'
    | 'arrIncludesSome'
    | 'weakEquals'
    | 'inNumberRange'
    | 'dayEquals'
    | 'in'
    | 'notIn'
    | 'notContains'
    | 'notStartsWith'
    | 'notEndsWith';


export interface SortOption {
    id: string;
    desc: boolean;
}

export interface FilterOption {
    id: string;
    value: any;
    filterFns: FilterFn;
}

export interface AdvancedFilterRule {
    id?: string;
    filterFns?: FilterFn;
    value?: any;
    condition?: 'AND' | 'OR';
    rules?: AdvancedFilterRule[];
}

export interface AdvancedFilter {
    condition: 'AND' | 'OR';
    rules: AdvancedFilterRule[];
}

export interface ApiQueryParams {
    page?: number;
    perPage?: number;
    sorting?: SortOption[];
    filters?: FilterOption[];
    advanceFilter?: AdvancedFilter;
    fields?: string[];
    count_only?: boolean;
}

export const utf8ToBase64 = (str: string): string => {
    return window.btoa(
        encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) =>
            String.fromCharCode(parseInt(p1, 16))
        )
    );
};

export const buildQueryParams = (params: ApiQueryParams): URLSearchParams => {
    const searchParams = new URLSearchParams();

    console.log(params);

    // 1. Pagination
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.perPage) searchParams.append('perPage', params.perPage.toString());
    if (params.count_only) searchParams.append('count_only', '1');

    // 2. Fields
    if (params.fields) searchParams.append('fields', params.fields.join(','));

    // 3. Sorting (Base64)
    if (params.sorting && params.sorting.length > 0) {
        const jsonString = JSON.stringify(params.sorting);
        searchParams.append('sorting', utf8ToBase64(jsonString));
    }

    // 4. Simple Filters (Base64)
    if (params.filters && params.filters.length > 0) {
        const validFilters = params.filters.filter(f => f.value !== null && f.value !== '' && f.value !== 'all');
        if (validFilters.length > 0) {
            const jsonString = JSON.stringify(validFilters);
            searchParams.append('filters', utf8ToBase64(jsonString));
        }
    }

    // 5. Advanced Filter (JSON String -> Base64 if needed, or just String)
    // ملاحظة: حسب صورتك، الـ advanceFilter يرسل كـ JSON String عادي وليس Base64
    // إذا كان الباك اند يتوقع JSON فقط:
    if (params.advanceFilter && params.advanceFilter.rules.length > 0) {
        const jsonString = JSON.stringify(params.advanceFilter);
        searchParams.append('advanceFilter', utf8ToBase64(jsonString));
    }

    return searchParams;
};