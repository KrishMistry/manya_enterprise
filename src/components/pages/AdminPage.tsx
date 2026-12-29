import React, { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  deleteAdminInquiry,
  fetchAdminInquiry,
  fetchAdminInquiries,
  fetchAdminSession,
  fetchAdminStats,
  loginAdmin,
  logoutAdmin,
  updateAdminInquiryStatus,
} from '../../api/client';
import { AdminInquiry, AdminInquiryStats, AdminUser } from '../../types';

const PAGE_SIZE = 20;
const STATUS_LABELS: Record<AdminInquiry['status'], string> = {
  new: 'New',
  reviewed: 'Reviewed',
  contacted: 'Contacted',
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}

export const AdminPage: React.FC = () => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<AdminInquiry[]>([]);
  const [stats, setStats] = useState<AdminInquiryStats | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<AdminInquiry | null>(null);
  const [listBusy, setListBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetchAdminSession()
      .then((session) => {
        if (!active) return;
        setCsrfToken(session.csrfToken);
        setUser(session.authenticated ? session.user : null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Admin service unavailable.');
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setOffset(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setListBusy(true);
    setError('');
    Promise.all([
      fetchAdminInquiries({ limit: PAGE_SIZE, offset, search, status: statusFilter }),
      fetchAdminStats(),
    ])
      .then(([page, summary]) => {
        if (!active) return;
        setRows(page.data);
        setTotal(page.total);
        setStats(summary.data);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Could not load inquiries.');
      })
      .finally(() => {
        if (active) setListBusy(false);
      });
    return () => { active = false; };
  }, [user, offset, search, statusFilter, refreshVersion]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setLoginBusy(true);
    setError('');
    try {
      const result = await loginAdmin(email, password, csrfToken);
      setUser(result.user);
      setCsrfToken(result.csrfToken);
      setPassword('');
      setOffset(0);
    } catch (requestError: unknown) {
      setPassword('');
      setError(requestError instanceof Error ? requestError.message : 'Sign-in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    setActionBusy(true);
    try {
      await logoutAdmin(csrfToken);
      const session = await fetchAdminSession();
      setCsrfToken(session.csrfToken);
      setUser(null);
      setRows([]);
      setSelected(null);
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Sign-out failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const openInquiry = async (id: string) => {
    setError('');
    try {
      const result = await fetchAdminInquiry(id);
      setSelected(result.data);
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load inquiry details.');
    }
  };

  const changeStatus = async (nextStatus: AdminInquiry['status']) => {
    if (!selected || !user || user.role !== 'admin') return;
    setActionBusy(true);
    setError('');
    try {
      const result = await updateAdminInquiryStatus(selected.id, nextStatus, csrfToken);
      setSelected(result.data);
      setRows((current) => current.map((row) => row.id === result.data.id ? result.data : row));
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update inquiry.');
    } finally {
      setActionBusy(false);
    }
  };

  const removeInquiry = async () => {
    if (!selected || !user || user.role !== 'admin') return;
    const confirmed = window.confirm(`Permanently delete inquiry ${selected.reference}? This cannot be undone.`);
    if (!confirmed) return;
    setActionBusy(true);
    setError('');
    try {
      await deleteAdminInquiry(selected.id, csrfToken);
      setRows((current) => current.filter((row) => row.id !== selected.id));
      setTotal((current) => Math.max(0, current - 1));
      setSelected(null);
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete inquiry.');
    } finally {
      setActionBusy(false);
    }
  };

  if (initializing) {
    return <main className="min-h-screen bg-[#F4F7FA] grid place-items-center text-sm text-[#526173]">Checking admin session...</main>;
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#F4F7FA] text-[#172B43] flex items-center justify-center px-5 py-12">
        <section className="w-full max-w-[420px] bg-white border border-[#D8E0E9] border-t-4 border-t-[#14785E] p-7 sm:p-9">
          <a href="/" className="inline-flex items-center gap-2 text-sm text-[#45576B] hover:text-[#0D2947]">
            <ArrowLeft size={16} aria-hidden="true" /> Public website
          </a>
          <div className="mt-8 flex items-center gap-3">
            <span className="grid size-10 place-items-center bg-[#E8F3EF] text-[#14785E]"><ShieldCheck size={20} /></span>
            <div>
              <h1 className="text-xl font-bold">Inquiry administration</h1>
              <p className="mt-1 text-sm text-[#64748B]">Authorized staff only</p>
            </div>
          </div>
          {error && <div role="alert" className="mt-6 flex gap-2 border border-[#F1C4C1] bg-[#FFF5F4] p-3 text-sm text-[#9A3028]"><AlertCircle size={17} />{error}</div>}
          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <label className="block text-sm font-semibold">
              Email address
              <input
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 w-full border border-[#BECBD8] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#14785E] focus:ring-2 focus:ring-[#14785E]/15"
              />
            </label>
            <label className="block text-sm font-semibold">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 w-full border border-[#BECBD8] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#14785E] focus:ring-2 focus:ring-[#14785E]/15"
              />
            </label>
            <button disabled={loginBusy || !csrfToken} className="w-full bg-[#0D2947] px-4 py-3 text-sm font-semibold text-white hover:bg-[#17456F] disabled:cursor-not-allowed disabled:opacity-60">
              {loginBusy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          <p className="mt-5 border-t border-[#E3E8EE] pt-4 text-xs leading-relaxed text-[#69798A]">
            Password recovery is performed by an authorized server operator; there is no public reset link.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F7FA] text-[#172B43]">
      <header className="border-b border-[#D7E0E9] bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
          <div className="min-w-0">
            <a href="/" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#14785E]">Manya Enterprise</a>
            <h1 className="mt-1 text-lg font-bold">Inquiry administration</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold">{user.email}</span>
              <span className="block text-xs capitalize text-[#64748B]">{user.role}</span>
            </span>
            <button type="button" title="Sign out" aria-label="Sign out" disabled={actionBusy} onClick={handleLogout} className="grid size-10 place-items-center border border-[#D7E0E9] text-[#334A61] hover:bg-[#F4F7FA] disabled:opacity-50">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8">
        {error && <div role="alert" className="mb-5 flex items-center justify-between gap-3 border border-[#F1C4C1] bg-[#FFF5F4] p-3 text-sm text-[#9A3028]"><span className="flex items-center gap-2"><AlertCircle size={17} />{error}</span><button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}

        <section className="grid grid-cols-2 gap-3 border-b border-[#D7E0E9] pb-6 sm:grid-cols-3">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-[#6B7C8F]">All inquiries</p><p className="mt-1 text-2xl font-bold">{stats?.total ?? '—'}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wider text-[#6B7C8F]">Last 48 hours</p><p className="mt-1 text-2xl font-bold">{stats?.recentCount ?? '—'}</p></div>
          <div className="col-span-2 sm:col-span-1"><p className="text-xs font-semibold uppercase tracking-wider text-[#6B7C8F]">Page results</p><p className="mt-1 text-2xl font-bold">{total}</p></div>
        </section>

        <section className="pt-6" aria-label="Inquiry list">
          <div className="flex flex-col gap-3 border-b border-[#D7E0E9] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold">Inquiries</h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative min-w-0 sm:w-[290px]">
                <span className="sr-only">Search inquiries</span>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#718096]" />
                <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, company, phone..." className="w-full border border-[#BECBD8] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#14785E]" />
              </label>
              <label>
                <span className="sr-only">Filter by status</span>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setOffset(0); }} className="w-full border border-[#BECBD8] bg-white px-3 py-2 text-sm sm:w-auto">
                  <option value="">All statuses</option>
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="contacted">Contacted</option>
                </select>
              </label>
              <button type="button" title="Refresh inquiries" aria-label="Refresh inquiries" onClick={() => setRefreshVersion((current) => current + 1)} className="grid size-10 place-items-center border border-[#BECBD8] bg-white text-[#334A61] hover:bg-[#F4F7FA]"><RefreshCw size={16} /></button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead><tr className="border-b border-[#CAD5E0] text-xs uppercase tracking-wide text-[#627489]">
                <th scope="col" className="py-3 pr-4">Reference</th><th scope="col" className="py-3 pr-4">Contact</th><th scope="col" className="py-3 pr-4">Service</th><th scope="col" className="py-3 pr-4">Received</th><th scope="col" className="py-3 pr-4">Status</th>
              </tr></thead>
              <tbody>
                {listBusy && <tr><td colSpan={5} className="py-8 text-center text-[#64748B]">Loading inquiries...</td></tr>}
                {!listBusy && rows.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-[#64748B]">No inquiries match this view.</td></tr>}
                {!listBusy && rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#E1E7ED] hover:bg-white">
                    <td className="py-3 pr-4"><button className="font-mono text-xs font-semibold text-[#126A55] hover:underline" onClick={() => void openInquiry(row.id)}>{row.reference}</button></td>
                    <td className="py-3 pr-4"><button className="text-left" onClick={() => void openInquiry(row.id)}><span className="block font-semibold">{row.fullName}</span><span className="mt-0.5 block text-xs text-[#64748B]">{row.companyName || row.emailAddress}</span></button></td>
                    <td className="py-3 pr-4">{row.serviceRequired}</td>
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-[#5D6E80]">{formatDate(row.createdAt)}</td>
                    <td className="py-3 pr-4"><span className="inline-block border border-[#CFD8E2] bg-white px-2 py-1 text-xs">{STATUS_LABELS[row.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[#D7E0E9] py-3 text-sm">
            <span className="text-xs text-[#64748B]">{total === 0 ? '0 results' : `${offset + 1}-${Math.min(offset + PAGE_SIZE, total)} of ${total}`}</span>
            <div className="flex gap-2">
              <button type="button" title="Previous page" aria-label="Previous page" disabled={offset === 0 || listBusy} onClick={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))} className="grid size-9 place-items-center border border-[#BECBD8] bg-white disabled:opacity-40"><ChevronLeft size={17} /></button>
              <button type="button" title="Next page" aria-label="Next page" disabled={offset + PAGE_SIZE >= total || listBusy} onClick={() => setOffset((current) => current + PAGE_SIZE)} className="grid size-9 place-items-center border border-[#BECBD8] bg-white disabled:opacity-40"><ChevronRight size={17} /></button>
            </div>
          </div>
        </section>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#07182A]/45" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="inquiry-detail-title" className="h-full w-full max-w-[580px] overflow-y-auto border-l border-[#D5DEE8] bg-white shadow-2xl">
            <header className="sticky top-0 flex items-center justify-between border-b border-[#DCE3EA] bg-white px-5 py-4">
              <div><p className="font-mono text-xs text-[#14785E]">{selected.reference}</p><h2 id="inquiry-detail-title" className="mt-1 text-lg font-bold">Inquiry details</h2></div>
              <button type="button" title="Close details" aria-label="Close details" onClick={() => setSelected(null)} className="grid size-9 place-items-center border border-[#D7E0E9]"><X size={17} /></button>
            </header>
            <div className="space-y-5 px-5 py-5 text-sm">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Contact name</dt><dd className="mt-1 font-semibold">{selected.fullName}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Company</dt><dd className="mt-1">{selected.companyName || 'Not provided'}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Email</dt><dd className="mt-1 break-all">{selected.emailAddress}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Phone</dt><dd className="mt-1">{selected.phoneNumber}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Service</dt><dd className="mt-1">{selected.serviceRequired}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Received</dt><dd className="mt-1">{formatDate(selected.createdAt)}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Plant capacity</dt><dd className="mt-1">{selected.plantCapacity || 'Not provided'}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Location</dt><dd className="mt-1">{selected.locationCity || 'Not provided'}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-[#6B7C8F]">Timeline</dt><dd className="mt-1">{selected.urgencyLevel || 'Not provided'}</dd></div>
              </dl>
              <div className="border-t border-[#E1E7ED] pt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7C8F]">Message</h3><p className="mt-2 whitespace-pre-wrap leading-relaxed">{selected.message || 'No message provided.'}</p></div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#E1E7ED] pt-4">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#6B7C8F]">Status
                  <select disabled={actionBusy || user.role !== 'admin'} value={selected.status} onChange={(event) => void changeStatus(event.target.value as AdminInquiry['status'])} className="mt-1.5 block border border-[#BECBD8] bg-white px-3 py-2 text-sm font-normal text-[#172B43] disabled:bg-[#F4F7FA]">
                    <option value="new">New</option><option value="reviewed">Reviewed</option><option value="contacted">Contacted</option>
                  </select>
                </label>
                {user.role === 'admin' && <button type="button" disabled={actionBusy} onClick={() => void removeInquiry()} className="border border-[#B73B32] px-3 py-2 text-sm font-semibold text-[#A12E27] hover:bg-[#FFF5F4] disabled:opacity-50">Delete inquiry</button>}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};
