import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LibrarianDashboard } from './components/LibrarianDashboard';
import { PatronPortal } from './components/PatronPortal';
import { BookDetailModal } from './components/BookDetailModal';
import { DigitalCardModal } from './components/DigitalCardModal';

import {
  INITIAL_BOOKS,
  INITIAL_LOANS,
  INITIAL_FINES,
  INITIAL_RESERVATIONS,
  INITIAL_USERS,
  INITIAL_CATEGORIES,
} from './lib/mockData';

import type { Book, Loan, Fine, Reservation, User, UserRole } from './lib/types';
import { issueBookLoan, returnBookLoan } from './lib/businessLogic';

const NAME_MAP: Record<string, string> = {
  'Eleanor Vance': 'Ananya Sharma',
  'Marcus Brody': 'Aarav Patel',
  'Dr. Arthur Pendelton': 'Dr. Arjun Verma',
};

const sanitizeNames = <T extends { userName?: string; waivedBy?: string }>(items: T[]): T[] => {
  return items.map((item) => ({
    ...item,
    ...(item.userName && NAME_MAP[item.userName] ? { userName: NAME_MAP[item.userName] } : {}),
    ...(item.waivedBy && NAME_MAP[item.waivedBy] ? { waivedBy: NAME_MAP[item.waivedBy] } : {}),
  }));
};

export function App() {
  // App State with local storage persistence
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem('lms_books');
    if (!saved) return INITIAL_BOOKS;
    try {
      const parsed: Book[] = JSON.parse(saved);
      const existingIds = new Set(parsed.map((b) => b.id));
      const missingInitial = INITIAL_BOOKS.filter((b) => !existingIds.has(b.id));
      return [...parsed, ...missingInitial];
    } catch {
      return INITIAL_BOOKS;
    }
  });

  const [loans, setLoans] = useState<Loan[]>(() => {
    const saved = localStorage.getItem('lms_loans');
    return saved ? sanitizeNames(JSON.parse(saved)) : INITIAL_LOANS;
  });

  const [fines, setFines] = useState<Fine[]>(() => {
    const saved = localStorage.getItem('lms_fines');
    return saved ? sanitizeNames(JSON.parse(saved)) : INITIAL_FINES;
  });

  const [reservations, setReservations] = useState<Reservation[]>(() => {
    const saved = localStorage.getItem('lms_reservations');
    return saved ? sanitizeNames(JSON.parse(saved)) : INITIAL_RESERVATIONS;
  });

  const [users] = useState<User[]>(INITIAL_USERS);
  const [categories] = useState(INITIAL_CATEGORIES);

  // Active user state (default: Patron Ananya Sharma)
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);

  // Dark Mode State
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('lms_theme') === 'dark';
  });

  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('explore');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [selectedBookForModal, setSelectedBookForModal] = useState<Book | null>(null);
  const [showDigitalCardModal, setShowDigitalCardModal] = useState<boolean>(false);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('lms_books', JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem('lms_loans', JSON.stringify(loans));
  }, [loans]);

  useEffect(() => {
    localStorage.setItem('lms_fines', JSON.stringify(fines));
  }, [fines]);

  useEffect(() => {
    localStorage.setItem('lms_reservations', JSON.stringify(reservations));
  }, [reservations]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('lms_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('lms_theme', 'light');
    }
  }, [darkMode]);

  // Role Switcher Handler
  const handleRoleSwitch = (newRole: UserRole) => {
    if (newRole === 'LIBRARIAN') {
      const staff = users.find((u) => u.role === 'LIBRARIAN') || users[2];
      setCurrentUser(staff);
      setActiveTab('dashboard');
    } else {
      const patron = users.find((u) => u.role === 'PATRON') || users[0];
      setCurrentUser(patron);
      setActiveTab('explore');
    }
  };

  // Circulation Handler: Issue Loan
  const handleIssueLoan = (barcode: string, patronId: string) => {
    const targetUser = users.find((u) => u.id === patronId) || currentUser;
    const result = issueBookLoan(books, loans, targetUser, barcode);
    setBooks(result.updatedBooks);
    setLoans(result.updatedLoans);
  };

  // Circulation Handler: Return Loan
  const handleReturnLoan = (barcode: string) => {
    const result = returnBookLoan(books, loans, reservations, fines, barcode);
    setBooks(result.updatedBooks);
    setLoans(result.updatedLoans);
    setReservations(result.updatedReservations);
    setFines(result.updatedFines);
  };

  // Fine Handler: Waive Fine
  const handleWaiveFine = (fineId: string, notes: string) => {
    setFines((prev) =>
      prev.map((f) =>
        f.id === fineId
          ? {
              ...f,
              status: 'WAIVED',
              waivedBy: currentUser.name,
              notes: `Waived by staff (${notes})`,
            }
          : f
      )
    );
  };

  // Inventory Handler: Update Copy Shelf Location
  const handleUpdateShelf = (bookId: string, copyId: string, newShelf: string) => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b;
        return {
          ...b,
          copies: b.copies.map((c) => (c.id === copyId ? { ...c, shelfLocation: newShelf } : c)),
        };
      })
    );
  };

  // Patron Handler: Place Hold Reservation
  const handleHoldBook = (bookId: string) => {
    const targetBook = books.find((b) => b.id === bookId);
    if (!targetBook) return;

    const existingQueueCount = reservations.filter((r) => r.bookId === bookId && r.status === 'WAITING').length;

    const newReservation: Reservation = {
      id: `res-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      bookId: targetBook.id,
      bookTitle: targetBook.title,
      bookCover: targetBook.coverImage,
      queuePosition: existingQueueCount + 1,
      status: 'WAITING',
      reservedAt: new Date().toISOString().split('T')[0],
    };

    setReservations([newReservation, ...reservations]);
  };

  // Patron Handler: Renew Loan
  const handleRenewLoan = (loanId: string) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const currentDue = new Date(l.dueDate);
        currentDue.setDate(currentDue.getDate() + 14);

        return {
          ...l,
          dueDate: currentDue.toISOString().split('T')[0],
          renewCount: l.renewCount + 1,
        };
      })
    );
  };

  // Add Book Handler
  const handleAddBook = (newBook: Book) => {
    setBooks([newBook, ...books]);
  };

  const overdueCount = loans.filter((l) => l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date())).length;

  const handleToggleDarkMode = () => {
    const toggle = () => setDarkMode((prev) => !prev);
    if ('startViewTransition' in document && typeof (document as any).startViewTransition === 'function') {
      (document as any).startViewTransition(toggle);
    } else {
      toggle();
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-slate-900 dark:text-slate-100 transition-colors duration-300 relative">
      
      {/* Ambient Aurora Glow Mesh */}
      <div className="aurora-bg">
        <div className="aurora-blob-1" />
        <div className="aurora-blob-2" />
        <div className="aurora-blob-3" />
      </div>
      
      {/* Top Bar Navigation */}
      <Navbar
        currentUser={currentUser}
        users={users}
        onSwitchUser={(user) => setCurrentUser(user)}
        onRoleSwitch={handleRoleSwitch}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onOpenDigitalCard={() => setShowDigitalCardModal(true)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        overdueCount={overdueCount}
        loans={loans}
        fines={fines}
        reservations={reservations}
        onRenewLoan={handleRenewLoan}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentUser.role === 'LIBRARIAN' ? (
          <LibrarianDashboard
            books={books}
            loans={loans}
            fines={fines}
            reservations={reservations}
            users={users}
            categories={categories}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onAddBook={handleAddBook}
            onIssueLoan={handleIssueLoan}
            onReturnLoan={handleReturnLoan}
            onWaiveFine={handleWaiveFine}
            onUpdateShelf={handleUpdateShelf}
            onOpenBookDetail={(b) => setSelectedBookForModal(b)}
          />
        ) : (
          <PatronPortal
            currentUser={currentUser}
            books={books}
            loans={loans}
            reservations={reservations}
            categories={categories}
            activeTab={activeTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onHoldBook={handleHoldBook}
            onRenewLoan={handleRenewLoan}
            onOpenBookDetail={(b) => setSelectedBookForModal(b)}
            onOpenDigitalCard={() => setShowDigitalCardModal(true)}
            onSelectTab={setActiveTab}
          />
        )}
      </main>

      {/* Book Detail Modal */}
      <BookDetailModal
        book={selectedBookForModal}
        onClose={() => setSelectedBookForModal(null)}
        onHoldBook={handleHoldBook}
      />

      {/* Digital QR Library Card Modal */}
      {showDigitalCardModal && (
        <DigitalCardModal
          user={currentUser}
          onClose={() => setShowDigitalCardModal(false)}
        />
      )}

      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500">
        <p>© 2026 Bibliotheca Library Management System. Executive Royal Sapphire Theme System. WCAG AA Compliant.</p>
      </footer>
    </div>
  );
}

export default App;
