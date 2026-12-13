/** One trademark as a registry reports it, reduced to what the assessment needs. */
export interface TrademarkRecord {
  id: string;
  name: string;
  /** Office code: EM (EUIPO), PL (UPRP), WO (WIPO), ... */
  office: string;
  status: TrademarkStatus;
  /** Nice classes (1–45). */
  classes: number[];
  owner?: string;
  url?: string;
}

export type TrademarkStatus = 'filed' | 'registered' | 'expired' | 'refused' | 'withdrawn' | 'other';

/** Port for any trademark search (TMview, a fake in tests). */
export interface TrademarkRegistry {
  search(term: string, classes: number[]): Promise<TrademarkRecord[]>;
}
