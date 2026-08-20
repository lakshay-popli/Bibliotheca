import React, { useState } from 'react';
import type { User, UserRole, Loan, Fine, Reservation } from '../lib/types';
import {
  Library,
  BookOpen,
  Shield,
  User as UserIcon,
  Moon,
  Sun,
  QrCode,
  Bell,
  Search,
  ChevronDown,
  AlertCircle,
  Clock,
  Sparkles,
  TrendingUp,
  X,
  Bookmark,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface NavbarProps {
  currentUser: User;
  users: User[];
  onSwitchUser: (user: User) => void;
  onRoleSwitch: (role: UserRole) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenDigitalCard: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  overdueCount: number;
  loans: Loan[];
  fines: Fine[];
  reservations: Reservation[];
  onRenewLoan: (loanId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  users,
  onSwitchUser,
  onRoleSwitch,
  darkMode,
  onToggleDarkMode,
  onOpenDigitalCard,
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  overdueCount: _overdueCount,
  loans,
  fines,
  reservations,
  onRenewLoan,
}) => {
  const [showNotificationsPopover, setShowNotificationsPopover] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<Set<string>>(new Set());

  const isPatron = currentUser.role === 'PATRON';

  // Overdue loans
  const userOverdueLoans = loans.filter(
    (l) =>
      (isPatron ? l.userId === currentUser.id : true) &&
      (l.status === 'OVERDUE' || (l.status === 'ACTIVE' && new Date(l.dueDate) < new Date()))
  );

  // Due soon loans (within 3 days)
  const today = new Date();
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(today.getDate() + 3);

  const userDueSoonLoans = loans.filter((l) => {
    if (l.status !== 'ACTIVE') return false;
    if (isPatron && l.userId !== currentUser.id) return false;
    const due = new Date(l.dueDate);
    return due >= today && due <= threeDaysFromNow;
  });

  // Unpaid fines
  const userFines = fines.filter(
    (f) => f.status === 'UNPAID' && (isPatron ? f.userId === currentUser.id : true)
  );

  // Active reservations
  const userReservations = reservations.filter(
    (r) => r.status === 'WAITING' && (isPatron ? r.userId === currentUser.id : true)
  );

  // Build notifications list
  interface NotificationItem {
    id: string;
    type: 'overdue' | 'due-soon' | 'fine' | 'hold';
    title: string;
    message: string;
    dateText: string;
    loanId?: string;
    canRenew?: boolean;
  }

  const rawNotifications: NotificationItem[] = [
    ...userOverdueLoans.map((l) => ({
      id: `overdue-${l.id}`,
      type: 'overdue' as const,
      title: `Overdue: ${l.bookTitle}`,
      message: `Return date was ${l.dueDate}. Please renew or return to desk.`,
      dateText: `Due: ${l.dueDate}`,
      loanId: l.id,
      canRenew: l.renewCount < l.maxRenews,
    })),
    ...userDueSoonLoans.map((l) => ({
      id: `duesoon-${l.id}`,
      type: 'due-soon' as const,
      title: `Due Soon: ${l.bookTitle}`,
      message: `Loan expires on ${l.dueDate}. Renew early to avoid fines.`,
      dateText: `Due: ${l.dueDate}`,
      loanId: l.id,
      canRenew: l.renewCount < l.maxRenews,
    })),
    ...userFines.map((f) => ({
      id: `fine-${f.id}`,
      type: 'fine' as const,
      title: `Unpaid Fine: $${f.amount.toFixed(2)}`,
      message: `Overdue fee for "${f.bookTitle}". ${f.notes || ''}`,
      dateText: `Issued: ${f.createdAt}`,
    })),
    ...userReservations.map((r) => ({
      id: `res-${r.id}`,
      type: 'hold' as const,
      title: `Hold Reservation: ${r.bookTitle}`,
      message: `Queue position: #${r.queuePosition}. Status: ${r.status}`,
      dateText: `Reserved: ${r.reservedAt}`,
    })),
  ];

  const activeNotifications = rawNotifications.filter((n) => !dismissedNotifIds.has(n.id));
  const unreadCount = activeNotifications.length;

  const handleDismissNotif = (id: string) => {
    setDismissedNotifIds((prev) => new Set(prev).add(id));
  };

  const handleClearAllNotifs = () => {
    setDismissedNotifIds(new Set(rawNotifications.map((n) => n.id)));
  };

  const readingProgressPct = Math.min(
    100,
    Math.round((currentUser.booksReadThisYear / currentUser.readingGoal) * 100)
  );

  return (
    <header className="sticky top-0 z-40 glass-panel border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
      
      {/* Click outside backdrop for popovers */}
      {(showNotificationsPopover || showProfileMenu) && (
        <div
          className="fixed inset-0 z-30 bg-black/10 dark:bg-black/20 backdrop-blur-[1px]"
          onClick={() => {
            setShowNotificationsPopover(false);
            setShowProfileMenu(false);
          }}
        />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Brand Title - Bibliotheca */}
          <div
            className="flex items-center gap-3 cursor-pointer group select-none"
            onClick={() => onSelectTab(currentUser.role === 'LIBRARIAN' ? 'dashboard' : 'explore')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/25 border border-blue-400/40 transition-transform duration-200 group-hover:scale-105">
              <Library className="w-5 h-5" />
            </div>
            <span className="text-xl font-black tracking-tight font-heading text-slate-900 dark:text-white">
              Bibliotheca
            </span>
          </div>

          {/* Quick Search input */}
          <div className="hidden md:flex flex-1 max-w-md items-center relative">
            <Search className="w-4 h-4 absolute left-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search catalog by title, author, or ISBN..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
            />
          </div>

          {/* Navigation Controls & Role Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 relative z-40">

            {/* Role Switcher Pill */}
            <div className="flex items-center p-1 bg-slate-200/80 dark:bg-slate-900/90 rounded-2xl border border-slate-300/80 dark:border-slate-800 shadow-inner">
              <button
                onClick={() => onRoleSwitch('PATRON')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold font-heading rounded-xl transition-all cursor-pointer ${
                  currentUser.role === 'PATRON'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20 ring-2 ring-blue-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Patron</span>
              </button>
              <button
                onClick={() => onRoleSwitch('LIBRARIAN')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold font-heading rounded-xl transition-all cursor-pointer ${
                  currentUser.role === 'LIBRARIAN'
                    ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white shadow-md ring-2 ring-blue-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Librarian</span>
              </button>
            </div>

            {/* Dark Mode Toggle */}
            <button
              onClick={onToggleDarkMode}
              title="Toggle Dark/Light Theme"
              className="p-2 text-slate-700 dark:text-amber-400 hover:text-blue-600 dark:hover:text-amber-300 rounded-2xl hover:bg-slate-200/80 dark:hover:bg-slate-800/90 transition-all duration-300 cursor-pointer border border-slate-200/60 dark:border-slate-800 hover:border-blue-400/50 dark:hover:border-amber-400/50 shadow-xs hover:shadow-md active:scale-95 group"
            >
              {darkMode ? (
                <Sun className="w-4.5 h-4.5 text-amber-400 fill-amber-400/20 group-hover:rotate-90 transition-transform duration-500 ease-out" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-slate-700 fill-slate-700/20 group-hover:-rotate-45 transition-transform duration-500 ease-out" />
              )}
            </button>

            {/* Notification Icon & Dropdown Popover */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotificationsPopover(!showNotificationsPopover);
                  setShowProfileMenu(false);
                }}
                title={unreadCount > 0 ? `${unreadCount} notification(s)` : 'Notifications'}
                className={`relative p-2 rounded-full transition-all cursor-pointer ${
                  showNotificationsPopover
                    ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500/50'
                    : unreadCount > 0
                    ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Popover Card */}
              {showNotificationsPopover && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="p-3.5 px-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-500" />
                      <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleClearAllNotifs}
                        className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {activeNotifications.length === 0 ? (
                      <div className="p-8 text-center space-y-2">
                        <div className="w-10 h-10 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">You're all caught up!</p>
                        <p className="text-[11px] text-slate-500">No active overdue alerts, hold updates, or pending fines.</p>
                      </div>
                    ) : (
                      activeNotifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-3.5 text-xs transition-colors flex gap-3 ${
                            notif.type === 'overdue'
                              ? 'bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                              : notif.type === 'fine'
                              ? 'bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex-shrink-0 mt-0.5">
                            {notif.type === 'overdue' ? (
                              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                            ) : notif.type === 'fine' ? (
                              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            ) : notif.type === 'due-soon' ? (
                              <Clock className="w-4 h-4 text-amber-500" />
                            ) : (
                              <Bookmark className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between">
                              <p className="font-bold text-slate-900 dark:text-slate-100 leading-tight">{notif.title}</p>
                              <button
                                onClick={() => handleDismissNotif(notif.id)}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                                title="Dismiss"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">{notif.message}</p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] text-slate-400 font-mono">{notif.dateText}</span>
                              <div className="flex gap-2">
                                {notif.loanId && notif.canRenew && (
                                  <button
                                    onClick={() => {
                                      if (notif.loanId) onRenewLoan(notif.loanId);
                                    }}
                                    className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[10px] shadow-2xs cursor-pointer"
                                  >
                                    Renew Book
                                  </button>
                                )}
                                {notif.type === 'fine' && (
                                  <button
                                    onClick={() => {
                                      onSelectTab('fines');
                                      setShowNotificationsPopover(false);
                                    }}
                                    className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-[10px] cursor-pointer"
                                  >
                                    View Fines
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 text-center">
                    <button
                      onClick={() => {
                        onSelectTab(isPatron ? 'my-loans' : 'circulation');
                        setShowNotificationsPopover(false);
                      }}
                      className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {isPatron ? 'Manage All My Loans & Holds →' : 'Go to Circulation Desk →'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive User Profile Trigger & Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotificationsPopover(false);
                }}
                className={`flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 p-1.5 rounded-full lg:rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all cursor-pointer ${
                  showProfileMenu ? 'bg-amber-50 dark:bg-amber-950/30 ring-2 ring-amber-500/40' : ''
                }`}
              >
                <div className="relative">
                  <img
                    src={currentUser.avatarUrl || '/avatars/ananya.jpg'}
                    alt={currentUser.name}
                    className="w-8 h-8 rounded-full object-cover border-2 border-amber-500/80 shadow-xs"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">{currentUser.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{currentUser.memberCode}</p>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* User Profile Dropdown Menu Card */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  
                  {/* User Card Header */}
                  <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-wide">
                        {currentUser.role} Account
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase">
                        {currentUser.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <img
                        src={currentUser.avatarUrl || '/avatars/ananya.jpg'}
                        alt={currentUser.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-md"
                      />
                      <div>
                        <h4 className="text-sm font-extrabold text-white leading-snug">{currentUser.name}</h4>
                        <p className="text-xs text-slate-300">{currentUser.email}</p>
                        <p className="text-[11px] text-amber-400 font-mono font-medium mt-0.5">{currentUser.memberCode}</p>
                      </div>
                    </div>

                    {/* Reading Goal Progress */}
                    {isPatron && (
                      <div className="pt-2 border-t border-slate-700/60 space-y-1.5 text-xs">
                        <div className="flex justify-between text-[11px] text-slate-300 font-medium">
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5 text-amber-400" /> Reading Goal
                          </span>
                          <span className="font-bold text-amber-300">
                            {currentUser.booksReadThisYear} / {currentUser.readingGoal} books ({readingProgressPct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-amber-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${readingProgressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions & Links */}
                  <div className="p-2 text-xs space-y-1">
                    {isPatron && (
                      <button
                        onClick={() => {
                          onOpenDigitalCard();
                          setShowProfileMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium transition-all text-left cursor-pointer"
                      >
                        <QrCode className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>View Digital Library Pass</span>
                      </button>
                    )}

                    {isPatron ? (
                      <>
                        <button
                          onClick={() => {
                            onSelectTab('my-loans');
                            setShowProfileMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium transition-all text-left cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4 text-slate-500" />
                          <span>My Loans & Active Holds</span>
                        </button>
                        <button
                          onClick={() => {
                            onSelectTab('goals');
                            setShowProfileMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium transition-all text-left cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          <span>Reading Stats & Annual Goals</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          onSelectTab('dashboard');
                          setShowProfileMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium transition-all text-left cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-slate-500" />
                        <span>Executive Analytics Dashboard</span>
                      </button>
                    )}

                    {/* Switch Demo User Account */}
                    <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 px-3 pb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Switch Account / User
                      </p>
                      <div className="space-y-1">
                        {users.map((u) => (
                          <button
                            key={u.id}
                            onClick={() => {
                              onSwitchUser(u);
                              onRoleSwitch(u.role);
                              setShowProfileMenu(false);
                            }}
                            className={`w-full flex items-center justify-between p-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                              u.id === currentUser.id
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <img
                                src={u.avatarUrl || '/avatars/ananya.jpg'}
                                alt={u.name}
                                className="w-5 h-5 rounded-full object-cover"
                              />
                              <span>{u.name}</span>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              {u.role}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>
              )}
            </div>

          </div>
        </div>

        {/* Tab Navigation links for views */}
        <div className="flex items-center space-x-6 py-2 overflow-x-auto text-xs font-semibold border-t border-slate-100 dark:border-slate-800/80">
          {currentUser.role === 'LIBRARIAN' ? (
            <>
              <button
                onClick={() => onSelectTab('dashboard')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Executive Analytics
              </button>
              <button
                onClick={() => onSelectTab('catalog')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Inventory & Shelf Tracking
              </button>
              <button
                onClick={() => onSelectTab('circulation')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'circulation'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Circulation Desk
              </button>
              <button
                onClick={() => onSelectTab('fines')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'fines'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Fines & Overrides
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onSelectTab('explore')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'explore'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Explore Catalog
              </button>
              <button
                onClick={() => onSelectTab('my-loans')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'my-loans'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                My Active Loans & Holds
              </button>
              <button
                onClick={() => onSelectTab('goals')}
                className={`pb-1 border-b-2 transition-all cursor-pointer ${
                  activeTab === 'goals'
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Reading Goals & Stats
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
