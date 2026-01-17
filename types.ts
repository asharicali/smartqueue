
export enum TicketStatus {
  WAITING = 'WAITING',
  SERVING = 'SERVING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface Ticket {
  id: string;
  number: number;
  timestamp: number;
  status: TicketStatus;
  station?: number; // The station number serving this ticket
}

export type ViewMode = 'TABLET' | 'MONITOR' | 'STAFF';
