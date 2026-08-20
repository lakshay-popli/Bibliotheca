import React, { useState } from 'react';
import type { Book, Loan, Reservation, User, Category } from '../lib/types';
import {
  BookOpen,
  Bookmark,
  Clock,
  Star,
  RefreshCw,
  Award,
  Sparkles,
  QrCode,
  Flame,
  ChevronRight,
  Filter,
  CheckCircle2
} from 'lucide-react';

interface PatronPortalProps {
  currentUser: User;
  books: Book[];
  loans: Loan[];
  reservations: Reservation[];
  categories: Category[];
  activeTab: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onHoldBook: (bookId: string) => void;
  onRenewLoan: (loanId: string) => void;
  onOpenBookDetail: (book: Book) => void;
  onOpenDigitalCard: () => void;
  onSelectTab: (tab: string) => void;
}

export const PatronPortal: React.FC<PatronPortalProps> = ({
  currentUser,
  books,
  loans,
  reservations,
  categories,
  activeTab,
  searchQuery,
  onSearchChange: _onSearchChange,
  onHoldBook,
  onRenewLoan,
  onOpenBookDetail,
  onOpenDigitalCard,
  onSelectTab,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // User's active loans & reservations
  const myActiveLoans = loans.filter((l) => l.userId === currentUser.id && l.status !== 'RETURNED');
  const myReturnedLoans = loans.filter((l) => l.userId === currentUser.id && l.status === 'RETURNED');
  const myLoans = myActiveLoans;
  const myReservations = reservations.filter((r) => r.userId === currentUser.id);

  // Filter Catalog Books
  const filteredBooks = books.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.isbn.includes(searchQuery);

    const matchesCategory = !selectedCategory || b.categoryId === selectedCategory;
    const matchesAvailability = !availableOnly || b.availableCopies > 0;

    return matchesSearch && matchesCategory && matchesAvailability;
  });

  // Recommended Books
  const recommendedBooks = books.filter((b) => b.availableCopies > 0).slice(0, 3);

  const handleHoldClick = (bookId: string) => {
    try {
      onHoldBook(bookId);
      setActionFeedback('Book hold request placed! You will be notified when available.');
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(err.message || 'Could not place hold.');
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  const handleRenewClick = (loanId: string) => {
    try {
      onRenewLoan(loanId);
      setActionFeedback('Loan successfully renewed for an additional 14 days!');
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(err.message || 'Renewal failed.');
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Toast Feedback Alert */}
      {actionFeedback && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-xs shadow-xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-200" />
            {actionFeedback}
          </span>
          <button onClick={() => setActionFeedback(null)} className="underline text-[10px] cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Catalog Explorer Tab */}
      {activeTab === 'explore' && (
        <div className="space-y-6">
          
          {/* Luxury Magazine Hero Showcase Banner */}
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 dark:from-indigo-950/80 dark:via-slate-900/95 dark:to-blue-950/90 text-white shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 border border-blue-500/35 backdrop-blur-2xl">
            <div className="space-y-4 max-w-2xl z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-blue-500/25 text-blue-200 dark:text-blue-300 border border-blue-400/40 font-heading backdrop-blur-sm shadow-inner">
                <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" /> Executive Bibliotheca • Welcome, {currentUser.name}
              </div>
              <h1 className="text-3xl sm:text-5xl font-black font-heading tracking-tight leading-[1.1] text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-indigo-200 dark:from-white dark:via-blue-200 dark:to-purple-200">
                Curated Literary Works & Physical Desk Reservations
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 dark:text-slate-300 leading-relaxed font-sans max-w-xl">
                Explore our editorial catalog, locate physical copy shelf tags across stacks, track borrowing status, and manage your digital pass.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 z-10 shrink-0">
              <button
                onClick={onOpenDigitalCard}
                className="flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-2xl transition-all shadow-xl shadow-blue-600/40 hover:shadow-blue-600/60 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 border border-blue-400/40"
              >
                <QrCode className="w-4.5 h-4.5" />
                Digital Library Pass
              </button>
              <button
                onClick={() => onSelectTab('my-loans')}
                className="flex items-center gap-2.5 px-6 py-3.5 bg-slate-900/90 hover:bg-slate-800 text-slate-100 font-bold text-xs rounded-2xl border border-slate-700/90 transition-all cursor-pointer backdrop-blur-md shadow-md"
              >
                <Clock className="w-4.5 h-4.5 text-blue-400" />
                My Loans ({myLoans.length})
              </button>
            </div>

            {/* Glowing background ambient lighting */}
            <div className="absolute -right-16 -top-16 w-96 h-96 bg-blue-500/25 dark:bg-blue-400/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-96 h-96 bg-indigo-500/20 dark:bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Search Filters & Genre Chips */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              
              {/* Category Chips */}
              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
                <div className="flex items-center gap-1.5 pr-2 text-slate-500 dark:text-slate-400 text-xs font-bold font-heading shrink-0">
                  <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Genres:</span>
                </div>
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold font-heading whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === null
                      ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950 shadow-md shadow-blue-600/20 ring-2 ring-blue-500/40'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  All Genres
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCategory(c.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold font-heading whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === c.id
                        ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950 shadow-md shadow-blue-600/20 ring-2 ring-blue-500/40'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* Available Only Toggle Switch */}
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap select-none bg-slate-100 dark:bg-slate-800/60 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span>Available Copies Only</span>
              </label>

            </div>
          </div>

          {/* Neo-Bento Book Catalog Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks.length === 0 ? (
              <div className="col-span-full text-center py-16 bento-card">
                <BookOpen className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-base font-bold font-heading text-slate-700 dark:text-slate-300">No books found matching criteria</h3>
                <p className="text-xs text-slate-500 mt-1">Try broadening your search query or clear filter selections.</p>
              </div>
            ) : (
              filteredBooks.map((b) => {
                const isAvailable = b.availableCopies > 0;
                const hasPendingHold = myReservations.some((r) => r.bookId === b.id && r.status !== 'CANCELLED');

                return (
                  <div
                    key={b.id}
                    className="bento-card overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:scale-[1.02]"
                  >
                    <div>
                      {/* Book Cover Container with 3D Depth */}
                      <div className="relative h-60 overflow-hidden bg-slate-950/90 p-4 flex items-center justify-center border-b border-slate-200 dark:border-slate-800/80">
                        <img
                          src={b.coverImage}
                          alt={b.title}
                          className="h-52 object-cover rounded-lg book-cover-3d cursor-pointer shadow-2xl"
                          onClick={() => onOpenBookDetail(b)}
                        />
                        <div className="absolute top-3 right-3 z-10">
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md backdrop-blur-md ${
                              isAvailable ? 'badge-available' : 'badge-borrowed'
                            }`}
                          >
                            {isAvailable ? `${b.availableCopies} Available` : 'All Borrowed'}
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 z-10">
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-slate-950/85 text-blue-300 backdrop-blur-md border border-blue-500/30">
                            {b.categoryName}
                          </span>
                        </div>
                      </div>

                      {/* Content details */}
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs font-bold">
                            <Star className="w-3.5 h-3.5 fill-blue-600 dark:fill-blue-400 text-blue-600 dark:text-blue-400" />
                            <span>{b.rating.toFixed(1)}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono font-medium">Shelf: {b.shelfLocation}</span>
                        </div>

                        <h3
                          onClick={() => onOpenBookDetail(b)}
                          className="font-black font-heading text-base text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer line-clamp-1 transition-colors leading-snug"
                        >
                          {b.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{b.author}</p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {b.description}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="p-4 pt-0 space-y-2">
                      {isAvailable ? (
                        <button
                          onClick={() => onOpenBookDetail(b)}
                          className="w-full py-2.5 px-3 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          View Physical Copies
                        </button>
                      ) : (
                        <button
                          onClick={() => handleHoldClick(b.id)}
                          disabled={hasPendingHold}
                          className={`w-full py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            hasPendingHold
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          {hasPendingHold ? 'Hold Placed in Queue' : 'Place 1-Click Hold'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* My Loans & Holds Tab */}
      {activeTab === 'my-loans' && (
        <div className="space-y-6">
          <div className="bento-card p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-500" />
                  My Active Loans & Hold Reservations
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track due dates, renew borrowing terms with 1-click, and monitor hold queue positions.</p>
              </div>
            </div>

            {/* Active Loans Section */}
            <div className="space-y-4">
              <h3 className="font-bold font-heading text-xs text-slate-900 dark:text-white uppercase tracking-wider">Currently Borrowed Books ({myActiveLoans.length})</h3>

              {myActiveLoans.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 italic">You currently have no active loans. Explore the catalog to borrow books!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myActiveLoans.map((l) => {
                    const isOverdue = l.status === 'OVERDUE' || new Date(l.dueDate) < new Date();

                    return (
                      <div
                        key={l.id}
                        className={`p-4 rounded-2xl border flex gap-4 transition-all ${
                          isOverdue
                            ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800'
                            : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <img src={l.bookCover} alt={l.bookTitle} className="w-18 h-26 object-cover rounded-xl shadow-md flex-shrink-0 book-cover-3d" />
                        
                        <div className="flex-1 space-y-1 text-xs">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isOverdue ? 'badge-overdue' : 'badge-borrowed'}`}>
                            {isOverdue ? 'OVERDUE' : 'ACTIVE LOAN'}
                          </span>
                          <h4 className="font-bold font-heading text-sm text-slate-900 dark:text-white line-clamp-1">{l.bookTitle}</h4>
                          <p className="text-[11px] text-slate-500 font-mono">Barcode: {l.copyBarcode}</p>
                          <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                            Due Date: <span className="font-bold text-amber-600 dark:text-amber-400">{l.dueDate}</span>
                          </p>

                          <div className="pt-2 flex items-center justify-between">
                            <span className="text-[10px] text-slate-400">Renews used: {l.renewCount}/{l.maxRenews}</span>
                            <button
                              onClick={() => handleRenewClick(l.id)}
                              disabled={l.renewCount >= l.maxRenews || isOverdue}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 dark:disabled:bg-slate-700 text-slate-950 text-[11px] font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Renew 14 Days
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Past Returned Books Section */}
            {myReturnedLoans.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="font-bold font-heading text-xs text-slate-900 dark:text-white uppercase tracking-wider">Borrowing History ({myReturnedLoans.length} Returned)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myReturnedLoans.map((l) => (
                    <div key={l.id} className="p-4 rounded-2xl border bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 flex gap-4 text-xs opacity-90">
                      <img src={l.bookCover} alt={l.bookTitle} className="w-16 h-22 object-cover rounded-xl shadow-xs flex-shrink-0" />
                      <div className="flex-1 space-y-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold badge-available">
                          RETURNED
                        </span>
                        <h4 className="font-bold font-heading text-sm text-slate-900 dark:text-white line-clamp-1">{l.bookTitle}</h4>
                        <p className="text-[11px] text-slate-500 font-mono">Barcode: {l.copyBarcode}</p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                          Returned on: {l.returnedAt || l.dueDate}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Reservations / Holds */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-bold font-heading text-xs text-slate-900 dark:text-white uppercase tracking-wider">Pending Book Holds ({myReservations.length})</h3>

              {myReservations.length === 0 ? (
                <p className="text-xs text-slate-500 py-2 italic">No active holds placed.</p>
              ) : (
                <div className="space-y-3">
                  {myReservations.map((r) => (
                    <div key={r.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <img src={r.bookCover} alt={r.bookTitle} className="w-12 h-16 object-cover rounded-lg shadow-xs" />
                        <div>
                          <h4 className="font-bold font-heading text-slate-900 dark:text-white">{r.bookTitle}</h4>
                          <p className="text-[11px] text-slate-500">Reserved on: {r.reservedAt}</p>
                        </div>
                      </div>
                      
                      <div className="text-right space-y-1">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'READY' ? 'badge-available' : 'badge-borrowed'}`}>
                          {r.status === 'READY' ? 'Ready for Pickup at Desk' : `Queue Position #${r.queuePosition}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Reading Goals & Stats Tab */}
      {activeTab === 'goals' && (
        <div className="space-y-6">
          <div className="bento-card p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  Reading Goals & Patron Analytics
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track annual reading targets, active streaks, and personalized book suggestions.</p>
              </div>
            </div>

            {/* Reading Goal Progress Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-700/60 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold font-heading text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" /> 2026 Annual Reading Challenge
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    You have read <span className="font-bold text-amber-600 dark:text-amber-400">{currentUser.booksReadThisYear}</span> out of <span className="font-bold">{currentUser.readingGoal}</span> books.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black font-heading text-slate-900 dark:text-white">
                    {Math.round((currentUser.booksReadThisYear / currentUser.readingGoal) * 100)}%
                  </span>
                </div>
              </div>

              {/* Progress bar line */}
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-3.5 rounded-full overflow-hidden p-0.5">
                <div
                  className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-1000 shadow-md"
                  style={{ width: `${Math.min(100, (currentUser.booksReadThisYear / currentUser.readingGoal) * 100)}%` }}
                />
              </div>

              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Great pace! You are 2 books ahead of your schedule for this quarter.</span>
              </div>
            </div>

            {/* Personalized Recommendations */}
            <div className="space-y-4">
              <h3 className="font-bold font-heading text-xs text-slate-900 dark:text-white flex items-center gap-2 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-500" /> Personalized Recommendations for You
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {recommendedBooks.map((b) => (
                  <div key={b.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex gap-3 bento-card">
                    <img src={b.coverImage} alt={b.title} className="w-14 h-20 object-cover rounded-lg shadow-xs flex-shrink-0 book-cover-3d" />
                    <div className="space-y-1 text-xs">
                      <span className="text-[9px] font-bold uppercase text-amber-600 dark:text-amber-400">{b.categoryName}</span>
                      <h4 className="font-bold font-heading text-slate-900 dark:text-white line-clamp-1">{b.title}</h4>
                      <p className="text-[10px] text-slate-500">{b.author}</p>
                      <button
                        onClick={() => onOpenBookDetail(b)}
                        className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline pt-1 flex items-center gap-0.5 cursor-pointer"
                      >
                        Explore <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
