import React from 'react';
import type { Book } from '../lib/types';
import { X, MapPin, Star, Layers, Bookmark } from 'lucide-react';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  onHoldBook: (bookId: string) => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  onClose,
  onHoldBook,
}) => {
  if (!book) return null;

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold font-heading uppercase tracking-widest text-blue-600 dark:text-blue-400">
            {book.categoryName} • Catalog Details
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-6">
            <img
              src={book.coverImage}
              alt={book.title}
              className="w-36 h-52 object-cover rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 flex-shrink-0 book-cover-3d"
            />
            
            <div className="space-y-3 flex-1 text-xs">
              <div>
                <h2 className="text-xl font-extrabold font-heading text-slate-900 dark:text-white leading-tight">{book.title}</h2>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mt-0.5">{book.author}</p>
              </div>

              <div className="flex items-center gap-4 text-slate-500 flex-wrap">
                <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-bold">
                  <Star className="w-4 h-4 fill-blue-600 dark:fill-blue-400 text-blue-600 dark:text-blue-400" /> {book.rating.toFixed(1)}
                </span>
                <span>{book.pageCount} Pages</span>
                <span>Year: {book.publishYear}</span>
                <span className="font-mono">ISBN: {book.isbn}</span>
              </div>

              <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="font-bold text-slate-800 dark:text-slate-200">Physical Location:</span>
                </div>
                <span className="font-extrabold text-blue-600 dark:text-blue-300 font-mono">{book.shelfLocation}</span>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs">
                {book.description}
              </p>
            </div>
          </div>

          {/* Copy Level Inventory Breakdown */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="font-bold font-heading text-xs text-slate-900 dark:text-white flex items-center justify-between uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Physical Barcode Copies ({book.copies.length})
              </span>
              <span className="text-xs font-normal text-slate-500 normal-case">
                {book.availableCopies} copy(ies) on shelf
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {book.copies.map((c) => (
                <div key={c.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900 dark:text-slate-100">{c.barcode}</p>
                    <p className="text-[10px] text-slate-500">Condition: {c.condition}</p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    c.status === 'AVAILABLE' ? 'badge-available' : 'badge-borrowed'
                  }`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 px-6 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {isAvailable ? 'Copies available for immediate circulation checkout.' : 'All copies checked out.'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
            >
              Close
            </button>
            {!isAvailable && (
              <button
                onClick={() => {
                  onHoldBook(book.id);
                  onClose();
                }}
                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Place Hold Request
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
