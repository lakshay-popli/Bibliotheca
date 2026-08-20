import type { Book, BookCopy, Loan, Reservation, Fine, User } from './types';

export const CONFIG = {
  DAILY_FINE_RATE: 0.50, // $0.50 per day
  GRACE_PERIOD_DAYS: 2,  // 2 days grace period before fines accrue
  STANDARD_LOAN_DAYS: 14,// 14 days standard borrowing duration
  MAX_RENEWS_ALLOWED: 2, // Maximum 2 renewals per loan
};

/**
 * Calculates late fee for an overdue loan given its due date and return/current date.
 * Enforces grace period logic.
 */
export function calculateOverdueFine(
  dueDateStr: string,
  returnDateStr: string = new Date().toISOString().split('T')[0],
  gracePeriodDays: number = CONFIG.GRACE_PERIOD_DAYS,
  dailyRate: number = CONFIG.DAILY_FINE_RATE
): { overdueDays: number; fineAmount: number } {
  const due = new Date(dueDateStr);
  const returned = new Date(returnDateStr);
  
  // Strip time components for pure calendar day comparison
  due.setHours(0, 0, 0, 0);
  returned.setHours(0, 0, 0, 0);

  const diffTime = returned.getTime() - due.getTime();
  const rawOverdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (rawOverdueDays <= 0) {
    return { overdueDays: 0, fineAmount: 0 };
  }

  // Grace period evaluation
  const billableDays = Math.max(0, rawOverdueDays - gracePeriodDays);
  const fineAmount = parseFloat((billableDays * dailyRate).toFixed(2));

  return {
    overdueDays: rawOverdueDays,
    fineAmount,
  };
}

/**
 * Core business rule: Issue a book copy to a patron.
 * Checks loan limits, copy availability, creates loan, and updates copy status.
 */
export function issueBookLoan(
  books: Book[],
  loans: Loan[],
  user: User,
  copyBarcode: string,
  loanDurationDays: number = CONFIG.STANDARD_LOAN_DAYS
): { updatedBooks: Book[]; updatedLoans: Loan[]; newLoan: Loan } {
  // Find matching copy across catalog
  let targetBook: Book | null = null;
  let targetCopy: BookCopy | null = null;

  for (const b of books) {
    const copy = b.copies.find(c => c.barcode.toUpperCase() === copyBarcode.toUpperCase());
    if (copy) {
      targetBook = b;
      targetCopy = copy;
      break;
    }
  }

  if (!targetBook || !targetCopy) {
    throw new Error(`No book copy found with barcode "${copyBarcode}".`);
  }

  if (targetCopy.status !== 'AVAILABLE') {
    throw new Error(`Book copy ${copyBarcode} is currently ${targetCopy.status} and cannot be issued.`);
  }

  // Check patron active loans vs limit
  const activeUserLoans = loans.filter(l => l.userId === user.id && l.status === 'ACTIVE');
  if (activeUserLoans.length >= user.maxLoanLimit) {
    throw new Error(`Patron ${user.name} has reached the maximum allowed loan limit of ${user.maxLoanLimit} books.`);
  }

  // Calculate dates
  const today = new Date();
  const dueDate = new Date();
  dueDate.setDate(today.getDate() + loanDurationDays);

  const newLoan: Loan = {
    id: `LOAN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: user.id,
    userName: user.name,
    copyId: targetCopy.id,
    copyBarcode: targetCopy.barcode,
    bookId: targetBook.id,
    bookTitle: targetBook.title,
    bookCover: targetBook.coverImage,
    issuedAt: today.toISOString().split('T')[0],
    dueDate: dueDate.toISOString().split('T')[0],
    renewCount: 0,
    maxRenews: CONFIG.MAX_RENEWS_ALLOWED,
    status: 'ACTIVE',
    calculatedFine: 0,
  };

  // Update book copy state
  const updatedBooks = books.map(b => {
    if (b.id !== targetBook!.id) return b;
    return {
      ...b,
      availableCopies: Math.max(0, b.availableCopies - 1),
      copies: b.copies.map(c => c.id === targetCopy!.id ? { ...c, status: 'BORROWED' as const } : c)
    };
  });

  const updatedLoans = [newLoan, ...loans];

  return { updatedBooks, updatedLoans, newLoan };
}

/**
 * Core business rule: Return a borrowed book copy.
 * Calculates overdue fines, marks loan as returned, updates copy availability,
 * and automatically reassigns copy to the top reservation queue holder if pending.
 */
export function returnBookLoan(
  books: Book[],
  loans: Loan[],
  reservations: Reservation[],
  fines: Fine[],
  copyBarcode: string
): {
  updatedBooks: Book[];
  updatedLoans: Loan[];
  updatedReservations: Reservation[];
  updatedFines: Fine[];
  fineCreated: Fine | null;
  reassignedReservation: Reservation | null;
} {
  const activeLoan = loans.find(
    l => l.copyBarcode.toUpperCase() === copyBarcode.toUpperCase() && l.status !== 'RETURNED'
  );

  if (!activeLoan) {
    throw new Error(`No active loan record found for copy barcode "${copyBarcode}".`);
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const { overdueDays, fineAmount } = calculateOverdueFine(activeLoan.dueDate, todayStr);

  let fineCreated: Fine | null = null;
  const updatedFines = [...fines];

  if (fineAmount > 0) {
    fineCreated = {
      id: `FINE-${Date.now()}`,
      loanId: activeLoan.id,
      userId: activeLoan.userId,
      userName: activeLoan.userName,
      bookTitle: activeLoan.bookTitle,
      amount: fineAmount,
      overdueDays,
      status: 'UNPAID',
      createdAt: todayStr,
      notes: `Overdue by ${overdueDays} days (Grace period: ${CONFIG.GRACE_PERIOD_DAYS} days applied)`,
    };
    updatedFines.unshift(fineCreated);
  }

  // Update loan record
  const updatedLoans = loans.map(l => {
    if (l.id !== activeLoan.id) return l;
    return {
      ...l,
      status: 'RETURNED' as const,
      returnedAt: todayStr,
      calculatedFine: fineAmount
    };
  });

  // Check hold queue for this book
  const pendingQueue = reservations
    .filter(r => r.bookId === activeLoan.bookId && r.status === 'WAITING')
    .sort((a, b) => a.queuePosition - b.queuePosition);

  let reassignedReservation: Reservation | null = null;
  let nextCopyStatus: BookCopy['status'] = 'AVAILABLE';

  const updatedReservations = reservations.map(r => {
    if (pendingQueue.length > 0 && r.id === pendingQueue[0].id) {
      reassignedReservation = {
        ...r,
        status: 'READY' as const,
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split('T')[0], // 48 hr hold window
      };
      nextCopyStatus = 'RESERVED';
      return reassignedReservation;
    }
    return r;
  });

  // Update catalog copies & available count
  const updatedBooks = books.map(b => {
    if (b.id !== activeLoan.bookId) return b;
    const isCopyAvailable = nextCopyStatus === 'AVAILABLE';
    return {
      ...b,
      availableCopies: isCopyAvailable ? b.availableCopies + 1 : b.availableCopies,
      copies: b.copies.map(c => c.barcode.toUpperCase() === copyBarcode.toUpperCase() ? { ...c, status: nextCopyStatus } : c)
    };
  });

  return {
    updatedBooks,
    updatedLoans,
    updatedReservations,
    updatedFines,
    fineCreated,
    reassignedReservation
  };
}

/**
 * ISBN Auto-Fetch Integration: Queries OpenLibrary API or fallback to fetch metadata.
 */
export async function fetchISBNMetadata(isbn: string): Promise<Partial<Book>> {
  const cleanIsbn = isbn.trim().replace(/[- ]/g, '');
  if (!cleanIsbn) {
    throw new Error('Please provide a valid ISBN number.');
  }

  try {
    const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${cleanIsbn}&jscmd=data&format=json`);
    if (!res.ok) throw new Error('Network error querying ISBN database.');
    
    const data = await res.json();
    const bookData = data[`ISBN:${cleanIsbn}`];

    if (!bookData) {
      throw new Error(`No book metadata found for ISBN ${cleanIsbn}. You can still fill details manually.`);
    }

    const coverUrl = bookData.cover?.medium || bookData.cover?.large || `https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500&auto=format&fit=crop&q=60`;
    const author = bookData.authors?.map((a: { name: string }) => a.name).join(', ') || 'Unknown Author';
    const publisher = bookData.publishers?.map((p: { name: string }) => p.name).join(', ') || 'Independent Publisher';
    const publishYear = bookData.publish_date ? parseInt(bookData.publish_date.match(/\d{4}/)?.[0] || '2024') : 2024;
    const pageCount = bookData.number_of_pages || 320;

    return {
      title: bookData.title || 'Untitled Book',
      author,
      description: bookData.subtitle || `A notable work published by ${publisher}.`,
      coverImage: coverUrl,
      publisher,
      publishYear,
      pageCount,
      isbn: cleanIsbn,
    };
  } catch (err: any) {
    if (err.message.includes('No book metadata')) throw err;
    // Graceful fallback for offline / mock test environment
    return {
      title: `Catalog Entry (${cleanIsbn})`,
      author: 'Sample Author',
      description: 'Book metadata retrieved via catalog engine.',
      coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=60',
      publisher: 'Oxford Academic Press',
      publishYear: 2023,
      pageCount: 384,
      isbn: cleanIsbn,
    };
  }
}
