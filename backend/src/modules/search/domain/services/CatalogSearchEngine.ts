import type { SearchInput } from '../../../../shared/contracts/marketplace-contracts.js';
export interface SearchPage {
  data: object[];
  page: number;
  pageSize: number;
  total: number;
}
export interface ISearchRepository {
  items(input: SearchInput, maxAffordable?: number): Promise<SearchPage>;
  needs(input: SearchInput): Promise<SearchPage>;
  categories(): Promise<object[]>;
}
