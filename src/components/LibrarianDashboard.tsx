import React, { useState } from 'react';
import type { Book, Loan, Fine, Reservation, User, Category } from '../lib/types';
import { fetchISBNMetadata } from '../lib/businessLogic';
import {
  BookOpen,
  DollarSign,
  AlertTriangle,
  PlusCircle,
  Sparkles,
  ArrowRightLeft,
  CheckCircle,
  Clock,
  Layers,
  MapPin,
  Check,
  XCircle,
  RefreshCw,
  Search,
  X,
  Filter
} from 'lucide-react';

interface LibrarianDashboardProps {
  books: Book[];
  loans: Loan[];
  fines: Fine[];
  reservations: Reservation[];
  users: User[];
  categories: Category[];
  activeTab: string;
  onSelectTab?: (tab: string) => void;
  onAddBook: (newBook: Book) => void;
  onIssueLoan: (barcode: string, userId: string) => void;
  onReturnLoan: (barcode: string) => void;
  onWaiveFine: (fineId: string, notes: string) => void;
  onUpdateShelf: (bookId: string, copyId: string, newShelf: string) => void;
  onOpenBookDetail: (book: Book) => void;
}

export const LibrarianDashboard: React.FC<LibrarianDashboardProps> = ({
  books,
  loans,
  fines,
  reservations,
  users,
  categories,
  activeTab,
  onSelectTab,
  onAddBook,
  onIssueLoan,
  onReturnLoan,
  onWaiveFine,
  onUpdateShelf,
  onOpenBookDetail,
}) => {
  // Modal State for ISBN Auto-fetch
  const [showAddModal, setShowAddModal] = useState(false);
  const [isbnInput, setIsbnInput] = useState('');
  const [fetchingIsbn, setFetchingIsbn] = useState(false);
  const [isbnMessage, setIsbnMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Form State for new book
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState(2024);
  const [pageCount, setPageCount] = useState(300);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [totalCopiesCount, setTotalCopiesCount] = useState(2);
  const [shelfLoc, _setShelfLoc] = useState('Shelf 4B • Aisle 2');

  // Circulation Desk State
  const [circBarcode, setCircBarcode] = useState('');
  const [circPatronId, setCircPatronId] = useState(users[0]?.id || '');
  const [circMessage, setCircMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Shelf Editing State
  const [editingCopyId, setEditingCopyId] = useState<string | null>(null);
  const [tempShelfInput, setTempShelfInput] = useState('');

  // Fine Waiver Modal State
  const [selectedFineForWaiver, setSelectedFineForWaiver] = useState<Fine | null>(null);
  const [waiverReason, setWaiverReason] = useState('Academic hardship exemption');

  // Inventory Search Filter
  const [inventorySearch, setInventorySearch] = useState('');

  // Card Filter State
  const [cardFilter, setCardFilter] = useState<'all' | 'titles' | 'circulation' | 'overdue' | 'fines'>('all');
  const [tableStatusFilter, setTableStatusFilter] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');

  // Metrics Calculations
  const totalBooks = books.length;
  const totalPhysicalCopies = books.reduce((acc, b) => acc + b.totalCopies, 0);
  const activeLoansCount = loans.filter((l) => l.status === 'ACTIVE' || l.status === 'OVERDUE').length;
  const overdueLoansCount = loans.filter((l) => l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date())).length;
  const pendingReservationsCount = reservations.filter((r) => r.status === 'WAITING' || r.status === 'READY').length;
  const revenueCollected = fines.filter((f) => f.status === 'PAID').reduce((acc, f) => acc + f.amount, 0);
  const outstandingFines = fines.filter((f) => f.status === 'UNPAID').reduce((acc, f) => acc + f.amount, 0);

  // Filtered lists based on card filter selection & table status sub-filter
  const filteredFines = cardFilter === 'fines' ? fines.filter((f) => f.status === 'UNPAID') : fines;
  
  const baseLoans = cardFilter === 'overdue'
    ? loans.filter((l) => l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date()))
    : cardFilter === 'circulation'
    ? loans.filter((l) => l.status === 'ACTIVE' || l.status === 'OVERDUE')
    : loans;

  const filteredLoans = baseLoans.filter((l) => {
    if (tableStatusFilter === 'all') return true;
    if (tableStatusFilter === 'active') {
      return l.status === 'ACTIVE' && new Date(l.dueDate) >= new Date();
    }
    if (tableStatusFilter === 'overdue') {
      return l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date());
    }
    if (tableStatusFilter === 'returned') {
      return l.status === 'RETURNED';
    }
    return true;
  });

  // ISBN Auto Fetch Handler
  const handleAutoFetchIsbn = async () => {
    if (!isbnInput.trim()) return;
    setFetchingIsbn(true);
    setIsbnMessage(null);

    try {
      const meta = await fetchISBNMetadata(isbnInput);
      if (meta.title) setTitle(meta.title);
      if (meta.author) setAuthor(meta.author);
      if (meta.description) setDescription(meta.description);
      if (meta.coverImage) setCoverImage(meta.coverImage);
      if (meta.publisher) setPublisher(meta.publisher);
      if (meta.publishYear) setPublishYear(meta.publishYear);
      if (meta.pageCount) setPageCount(meta.pageCount);

      setIsbnMessage({ text: 'Book metadata successfully fetched from Open Library API!', type: 'success' });
    } catch (err: any) {
      setIsbnMessage({ text: err.message || 'Could not fetch metadata.', type: 'error' });
    } finally {
      setFetchingIsbn(false);
    }
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !author) return;

    const bookId = `book-${Date.now()}`;
    const selectedCat = categories.find((c) => c.id === categoryId);

    const createdCopies = Array.from({ length: totalCopiesCount }).map((_, i) => ({
      id: `copy-${bookId}-${i + 1}`,
      barcode: `BC-${isbnInput.replace(/[- ]/g, '') || 'CAT'}-${String(i + 1).padStart(2, '0')}`,
      bookId,
      status: 'AVAILABLE' as const,
      condition: 'NEW' as const,
      shelfLocation: shelfLoc,
      acquiredDate: new Date().toISOString().split('T')[0],
    }));

    const newBook: Book = {
      id: bookId,
      isbn: isbnInput || `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      title,
      author,
      description: description || 'No summary available.',
      coverImage: coverImage || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
      publisher: publisher || 'Independent Publisher',
      publishYear: publishYear || 2024,
      pageCount: pageCount || 300,
      language: 'English',
      totalCopies: totalCopiesCount,
      availableCopies: totalCopiesCount,
      shelfLocation: shelfLoc,
      categoryId,
      categoryName: selectedCat?.name || 'General',
      rating: 5.0,
      copies: createdCopies,
    };

    onAddBook(newBook);
    setShowAddModal(false);
    // Reset form
    setTitle('');
    setAuthor('');
    setIsbnInput('');
    setDescription('');
    setCoverImage('');
  };

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!circBarcode) return;
    try {
      onIssueLoan(circBarcode, circPatronId);
      setCircMessage({ text: `Copy ${circBarcode} successfully issued to patron!`, type: 'success' });
      setCircBarcode('');
    } catch (err: any) {
      setCircMessage({ text: err.message || 'Issue failed.', type: 'error' });
    }
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!circBarcode) return;
    try {
      onReturnLoan(circBarcode);
      setCircMessage({ text: `Copy ${circBarcode} successfully processed & returned.`, type: 'success' });
      setCircBarcode('');
    } catch (err: any) {
      setCircMessage({ text: err.message || 'Return failed.', type: 'error' });
    }
  };

  // Filter Inventory Books
  const inventoryFilteredBooks = books.filter(
    (b) =>
      b.title.toLowerCase().includes(inventorySearch.toLowerCase()) ||
      b.author.toLowerCase().includes(inventorySearch.toLowerCase()) ||
      b.isbn.includes(inventorySearch)
  );

  return (
    <div className="space-y-8">
      {/* Overview Analytics Bento Cards (Clickable Filter Controls) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        
        {/* Card 1: Total Titles & Copies */}
        <div
          onClick={() => {
            const nextFilter = cardFilter === 'titles' ? 'all' : 'titles';
            setCardFilter(nextFilter);
            if (onSelectTab) onSelectTab('catalog');
          }}
          className={`bento-card p-4 sm:p-5 xl:p-6 flex items-center justify-between gap-3 sm:gap-4 min-w-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group ${
            activeTab === 'catalog' || cardFilter === 'titles'
              ? 'ring-2 ring-blue-600 shadow-lg shadow-blue-600/10 border-blue-500/50'
              : 'hover:border-blue-500/40'
          }`}
          title="Click to view & filter Catalog Inventory"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading truncate">Total Titles & Copies</p>
            <h3 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white mt-1 flex items-baseline flex-wrap gap-x-1.5">
              <span>{totalBooks}</span>
              <span className="text-xs sm:text-sm font-semibold text-slate-500">({totalPhysicalCopies} copies)</span>
            </h3>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1.5 flex items-center gap-1 min-w-0">
              <CheckCircle className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">Fully cataloged • Click to open</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 2: Active Circulation */}
        <div
          onClick={() => {
            const nextFilter = cardFilter === 'circulation' ? 'all' : 'circulation';
            setCardFilter(nextFilter);
            if (onSelectTab) onSelectTab('circulation');
          }}
          className={`bento-card p-4 sm:p-5 xl:p-6 flex items-center justify-between gap-3 sm:gap-4 min-w-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group ${
            (activeTab === 'circulation' && cardFilter !== 'overdue') || cardFilter === 'circulation'
              ? 'ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/10 border-emerald-500/50'
              : 'hover:border-emerald-500/40'
          }`}
          title="Click to view & filter Active Circulation Desk"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading truncate">Active Circulation</p>
            <h3 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white mt-1 flex items-baseline flex-wrap gap-x-1.5">
              <span>{activeLoansCount}</span>
              <span className="text-xs sm:text-sm font-semibold text-slate-500">loans</span>
            </h3>
            <p className="text-xs text-blue-600 dark:text-blue-400 font-bold mt-1.5 flex items-center gap-1 min-w-0">
              <Clock className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{pendingReservationsCount} pending holds • Click to view</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
            <ArrowRightLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 3: Overdue Items */}
        <div
          onClick={() => {
            const nextFilter = cardFilter === 'overdue' ? 'all' : 'overdue';
            setCardFilter(nextFilter);
            if (onSelectTab) onSelectTab('circulation');
          }}
          className={`bento-card p-4 sm:p-5 xl:p-6 flex items-center justify-between gap-3 sm:gap-4 min-w-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group ${
            cardFilter === 'overdue'
              ? 'ring-2 ring-rose-500 shadow-lg shadow-rose-500/10 border-rose-500/50 bg-rose-500/5'
              : 'hover:border-rose-500/40'
          }`}
          title="Click to filter Overdue Items requiring staff action"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading truncate">Overdue Items</p>
            <h3 className="text-2xl sm:text-3xl font-black font-heading text-rose-600 dark:text-rose-400 mt-1">
              {overdueLoansCount}
            </h3>
            <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-1.5 flex items-center gap-1 min-w-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">Requires staff attention • Click to filter</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 4: Fine Revenue */}
        <div
          onClick={() => {
            const nextFilter = cardFilter === 'fines' ? 'all' : 'fines';
            setCardFilter(nextFilter);
            if (onSelectTab) onSelectTab('fines');
          }}
          className={`bento-card p-4 sm:p-5 xl:p-6 flex items-center justify-between gap-3 sm:gap-4 min-w-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group ${
            activeTab === 'fines' || cardFilter === 'fines'
              ? 'ring-2 ring-blue-600 shadow-lg shadow-blue-600/10 border-blue-500/50'
              : 'hover:border-blue-500/40'
          }`}
          title="Click to view Fine Revenue & Staff Overrides"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading truncate">Fine Revenue</p>
            <h3 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white mt-1">
              ${revenueCollected.toFixed(2)}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1.5 truncate">
              ${outstandingFines.toFixed(2)} outstanding • Click to view
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
            <DollarSign className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

      </div>

      {/* Active Stat Card Filter Status Bar */}
      {cardFilter !== 'all' && (
        <div className="p-3.5 px-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-xs font-bold flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>
              Active Stat Card Filter:{' '}
              <strong className="text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                {cardFilter === 'titles' && 'Catalog Titles & Inventory'}
                {cardFilter === 'circulation' && 'Active Circulation Loans'}
                {cardFilter === 'overdue' && 'Overdue Items Requiring Follow-Up'}
                {cardFilter === 'fines' && 'Outstanding Unpaid Fines'}
              </strong>
            </span>
          </div>
          <button
            onClick={() => setCardFilter('all')}
            className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all shadow-xs"
          >
            Clear Active Filter
          </button>
        </div>
      )}

      {/* Circulation Desk View */}
      {(activeTab === 'circulation' || activeTab === 'dashboard') && (
        <div className="bento-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-cyan-500" />
                Circulation Desk: Check-out & Return Terminal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Scan book barcode to issue loans or process instant returns.</p>
            </div>
          </div>

          {circMessage && (
            <div
              className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between ${
                circMessage.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              <span className="flex items-center gap-2">
                {circMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-rose-500" />}
                {circMessage.text}
              </span>
              <button onClick={() => setCircMessage(null)} className="underline text-[10px] cursor-pointer">Dismiss</button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Issue Loan Form */}
            <form onSubmit={handleIssueSubmit} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
              <h3 className="font-extrabold font-heading text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan-500" /> Issue Book Loan
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Book Copy Barcode</label>
                  <input
                    type="text"
                    value={circBarcode}
                    onChange={(e) => setCircBarcode(e.target.value)}
                    placeholder="e.g. BC-978014-01"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Select Patron Account</label>
                  <select
                    value={circPatronId}
                    onChange={(e) => setCircPatronId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                  >
                    {users
                      .filter((u) => u.role === 'PATRON')
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.memberCode})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                Issue Loan (14-Day Term)
              </button>
            </form>

            {/* Quick Return Form */}
            <form onSubmit={handleReturnSubmit} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
              <h3 className="font-extrabold font-heading text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-emerald-500" /> Process Book Return
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Scan / Enter Barcode</label>
                  <input
                    type="text"
                    value={circBarcode}
                    onChange={(e) => setCircBarcode(e.target.value)}
                    placeholder="e.g. BC-978014-02"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Processing return will automatically calculate overdue fines (if applicable) and notify next patron on hold queue.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                Process Return & Check Shelf Location
              </button>
            </form>

          </div>

          {/* Active / Overdue Loans Records List */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h3 className="font-extrabold font-heading text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                {cardFilter === 'overdue' ? 'Overdue Loans (Action Required)' : 'Active Loans & Circulation Records'}
              </h3>
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                <span className="text-slate-500 font-semibold mr-1">Status:</span>
                {(['all', 'active', 'overdue', 'returned'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setTableStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold capitalize transition-all cursor-pointer ${
                      tableStatusFilter === st
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <span className="text-xs text-slate-400 font-medium ml-1">({filteredLoans.length})</span>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3.5 px-4">Patron Name</th>
                    <th className="p-3.5 px-4">Book Title & Barcode</th>
                    <th className="p-3.5 px-4">Issue Date</th>
                    <th className="p-3.5 px-4">Due Date</th>
                    <th className="p-3.5 px-4">Status</th>
                    <th className="p-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
                  {filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-slate-500 italic">No matching loan records found.</td>
                    </tr>
                  ) : (
                    filteredLoans.map((l) => {
                      const isReturned = l.status === 'RETURNED';
                      const isOverdue = !isReturned && (l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date()));
                      return (
                        <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3.5 px-4 font-bold text-slate-900 dark:text-white">{l.userName}</td>
                          <td className="p-3.5 px-4">
                            <p className="font-bold text-slate-900 dark:text-white">{l.bookTitle}</p>
                            <p className="text-[10px] font-mono text-slate-500">{l.copyBarcode}</p>
                          </td>
                          <td className="p-3.5 px-4 text-slate-500">{l.issuedAt}</td>
                          <td className="p-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">{l.dueDate}</td>
                          <td className="p-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isReturned
                                  ? 'badge-available'
                                  : isOverdue
                                  ? 'badge-overdue'
                                  : 'badge-borrowed'
                              }`}
                            >
                              {isReturned ? 'RETURNED' : isOverdue ? 'OVERDUE' : l.status}
                            </span>
                          </td>
                          <td className="p-3.5 px-4 text-right">
                            {isReturned ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 px-3 py-1 bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 rounded-xl">
                                <Check className="w-3.5 h-3.5" /> Returned
                              </span>
                            ) : (
                              <button
                                onClick={() => {
                                  try {
                                    onReturnLoan(l.copyBarcode);
                                    setCircMessage({ text: `Copy ${l.copyBarcode} successfully returned!`, type: 'success' });
                                  } catch (err: any) {
                                    setCircMessage({ text: err.message || 'Return failed', type: 'error' });
                                  }
                                }}
                                className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs transition-all flex items-center gap-1 ml-auto"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Process Return
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Inventory & Shelf Tracking View */}
      {(activeTab === 'catalog' || activeTab === 'dashboard') && (
        <div className="bento-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-500" />
                Catalog Inventory & Physical Shelf Tracking
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Manage titles, update copy shelf locations, and auto-fetch metadata from Open Library.</p>
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Add Title via ISBN Auto-fetch
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
              placeholder="Search catalog inventory by title or barcode..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Catalog Inventory Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3.5 px-4">Book Title & Author</th>
                  <th className="p-3.5 px-4">ISBN</th>
                  <th className="p-3.5 px-4">Category</th>
                  <th className="p-3.5 px-4">Physical Copies</th>
                  <th className="p-3.5 px-4">Shelf Location</th>
                  <th className="p-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
                {inventoryFilteredBooks.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 px-4 font-bold flex items-center gap-3">
                      <img src={b.coverImage} alt={b.title} className="w-8 h-12 object-cover rounded shadow-xs flex-shrink-0" />
                      <div>
                        <p className="font-heading text-sm font-extrabold text-slate-900 dark:text-white">{b.title}</p>
                        <p className="text-[11px] text-slate-500 font-normal">{b.author}</p>
                      </div>
                    </td>
                    <td className="p-3.5 px-4 font-mono text-[11px] text-slate-500">{b.isbn}</td>
                    <td className="p-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {b.categoryName}
                      </span>
                    </td>
                    <td className="p-3.5 px-4 font-semibold">
                      {b.availableCopies} / {b.totalCopies} available
                    </td>
                    <td className="p-3.5 px-4">
                      {editingCopyId === b.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={tempShelfInput}
                            onChange={(e) => setTempShelfInput(e.target.value)}
                            className="px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-cyan-500 text-slate-900 dark:text-slate-100"
                          />
                          <button
                            onClick={() => {
                              if (b.copies[0]) onUpdateShelf(b.id, b.copies[0].id, tempShelfInput);
                              setEditingCopyId(null);
                            }}
                            className="p-1 text-emerald-500 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => {
                            setEditingCopyId(b.id);
                            setTempShelfInput(b.shelfLocation);
                          }}
                          className="flex items-center gap-1 font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          title="Click to edit shelf location"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {b.shelfLocation}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 px-4 text-right">
                      <button
                        onClick={() => onOpenBookDetail(b)}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Inspect Copies
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fines & Overrides View */}
      {(activeTab === 'fines' || activeTab === 'dashboard') && (
        <div className="bento-card p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-cyan-500" />
                Fines Management & Staff Overrides
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Review calculated overdue penalties and execute authorized fine waivers.</p>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3.5 px-4">Patron Name</th>
                  <th className="p-3.5 px-4">Book Title</th>
                  <th className="p-3.5 px-4">Overdue Days</th>
                  <th className="p-3.5 px-4">Fine Amount</th>
                  <th className="p-3.5 px-4">Status</th>
                  <th className="p-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
                {filteredFines.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 px-4 font-bold text-slate-900 dark:text-white">{f.userName}</td>
                    <td className="p-3.5 px-4 font-medium">{f.bookTitle}</td>
                    <td className="p-3.5 px-4 font-mono text-slate-500">{f.overdueDays} days</td>
                    <td className="p-3.5 px-4 font-bold text-cyan-600 dark:text-cyan-400">${f.amount.toFixed(2)}</td>
                    <td className="p-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          f.status === 'PAID'
                            ? 'badge-available'
                            : f.status === 'WAIVED'
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            : 'badge-overdue'
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="p-3.5 px-4 text-right">
                      {f.status === 'UNPAID' && (
                        <button
                          onClick={() => setSelectedFineForWaiver(f)}
                          className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                          Waive Fine
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ISBN Auto-fetch Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-500 font-heading flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Add Catalog Item (ISBN Lookup)
              </span>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ISBN Auto Fetch Section */}
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-3">
              <label className="block text-xs font-bold text-slate-900 dark:text-white">Quick Fetch via ISBN Barcode</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={isbnInput}
                  onChange={(e) => setIsbnInput(e.target.value)}
                  placeholder="e.g. 9780141439518"
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={handleAutoFetchIsbn}
                  disabled={fetchingIsbn}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {fetchingIsbn ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Fetch
                </button>
              </div>
              {isbnMessage && (
                <p className={`text-[11px] font-bold ${isbnMessage.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                  {isbnMessage.text}
                </p>
              )}
            </div>

            {/* Manual Form */}
            <form onSubmit={handleCreateBook} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Book Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Author Name *</label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Cover Image URL</label>
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Copies Count</label>
                  <input
                    type="number"
                    min="1"
                    value={totalCopiesCount}
                    onChange={(e) => setTotalCopiesCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-500 font-bold hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md"
                >
                  Save & Add to Catalog
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Fine Waiver Modal */}
      {selectedFineForWaiver && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden p-6 space-y-4">
            <h3 className="font-extrabold font-heading text-slate-900 dark:text-white text-base">Confirm Fine Waiver</h3>
            <p className="text-xs text-slate-500">
              Waiving fine of <span className="font-bold text-blue-600 dark:text-blue-400">${selectedFineForWaiver.amount.toFixed(2)}</span> for {selectedFineForWaiver.userName}.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Reason for Waiver</label>
              <input
                type="text"
                value={waiverReason}
                onChange={(e) => setWaiverReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex gap-2 justify-end pt-2 text-xs">
              <button onClick={() => setSelectedFineForWaiver(null)} className="px-4 py-2 text-slate-500 font-bold">
                Cancel
              </button>
              <button
                onClick={() => {
                  onWaiveFine(selectedFineForWaiver.id, waiverReason);
                  setSelectedFineForWaiver(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl"
              >
                Approve Waiver
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
