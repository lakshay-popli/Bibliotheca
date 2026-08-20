export type UserRole = 'LIBRARIAN' | 'PATRON';

export type PatronStatus = 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  memberCode: string;
  status: PatronStatus;
  maxLoanLimit: number;
  readingGoal: number;
  avatarUrl?: string;
  booksReadThisYear: number;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export type CopyStatus = 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'MAINTENANCE' | 'LOST';
export type CopyCondition = 'NEW' | 'GOOD' | 'WORN' | 'DAMAGED';

export interface BookCopy {
  id: string;
  barcode: string;
  bookId: string;
  status: CopyStatus;
  condition: CopyCondition;
  shelfLocation?: string;
  acquiredDate: string;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  description: string;
  coverImage: string;
  publisher: string;
  publishYear: number;
  pageCount: number;
  language: string;
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string;
  categoryId: string;
  categoryName: string;
  rating: number;
  copies: BookCopy[];
}

export type LoanStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE' | 'LOST';

export interface Loan {
  id: string;
  userId: string;
  userName: string;
  copyId: string;
  copyBarcode: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  issuedAt: string;
  dueDate: string;
  returnedAt?: string;
  renewCount: number;
  maxRenews: number;
  status: LoanStatus;
  calculatedFine: number;
}

export type ReservationStatus = 'WAITING' | 'READY' | 'FULFILLED' | 'CANCELLED';

export interface Reservation {
  id: string;
  userId: string;
  userName: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  queuePosition: number;
  status: ReservationStatus;
  reservedAt: string;
  expiresAt?: string;
}

export type FineStatus = 'UNPAID' | 'PAID' | 'WAIVED';

export interface Fine {
  id: string;
  loanId: string;
  userId: string;
  userName: string;
  bookTitle: string;
  amount: number;
  overdueDays: number;
  status: FineStatus;
  paidAt?: string;
  waivedBy?: string;
  notes?: string;
  createdAt: string;
}

export interface SystemMetrics {
  totalBooks: number;
  totalCopies: number;
  activeLoans: number;
  overdueLoans: number;
  totalPatrons: number;
  pendingReservations: number;
  fineRevenueCollected: number;
  outstandingFines: number;
}
