import { useEffect, useState } from 'react';
import Risiko from './pages/Risiko';
import DashboardRAB from './pages/DashboardRAB';
import RiskTable from './pages/RiskTable';
import RABTable from './pages/RABTable';
import RABDetail from './pages/RABDetail';
import MasterTarif from './pages/MasterTarif';
import EntityForm from './pages/EntityForm';
import RiskForm from './pages/RiskForm';
import RiskUpload from './pages/RiskUpload';
import Panduan from './pages/Panduan';
import Login from './pages/Login';
import EntityEditModal from './pages/EntityEditModal';
import EntityScoreModal from './pages/EntityScoreModal';
import ConfirmDialog from './components/ui/confirm-dialog';
import { cn } from './lib/utils';

const THIS_YEAR   = new Date().getFullYear();
const YEAR_OPTIONS = [THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1];

const ALL_TABS = [
  { id: 'dashboard', label: 'Dashboard', roles: ['admin', 'user'] },
  { id: 'entitas',   label: 'Risiko',    roles: ['admin', 'user'] },
  { id: 'risiko',    label: 'Mandays',   roles: ['admin', 'user'] },
  { id: 'rab',       label: 'RAB',       roles: ['admin', 'user'] },
  { id: 'upload',    label: 'Upload Excel', roles: ['admin'] },
];

export default function App() {
  const [auth, setAuth]         = useState(null);   // { token, user }
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [entities, setEntities] = useState([]);
  const [risks, setRisks] = useState([]);
  const [rabs, setRabs] = useState([]);
  const [selectedRab, setSelectedRab] = useState(null);   // { entity_type, id, entity_name }
  const [showMasterTarif, setShowMasterTarif] = useState(false);
  const [ta, setTa] = useState(THIS_YEAR);
  const [showEntityModal, setShowEntityModal] = useState(false);
  const [editEntity, setEditEntity]           = useState(null);
  const [scoreEntity, setScoreEntity]         = useState(null);
  const [showPanduan, setShowPanduan] = useState(false);
  const [deleteEntityTarget, setDeleteEntityTarget] = useState(null); // { type, id, name }
  const [deletingEntity, setDeletingEntity]         = useState(false);

  // Patch global fetch agar semua /api call otomatis menyertakan token
  useEffect(() => {
    const orig = window.fetch;
    window.fetch = (url, opts = {}) => {
      const token = localStorage.getItem('rkp_token');
      if (token && typeof url === 'string' && url.startsWith('/api')) {
        opts = { ...opts, headers: { Authorization: `Bearer ${token}`, ...(opts.headers || {}) } };
      }
      return orig(url, opts);
    };
    return () => { window.fetch = orig; };
  }, []);

  // Cek token di localStorage saat pertama kali load
  useEffect(() => {
    const token = localStorage.getItem('rkp_token');
    const user  = (() => { try { return JSON.parse(localStorage.getItem('rkp_user')); } catch { return null; } })();
    if (token && user) {
      // Verifikasi token masih valid
      fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.ok ? r.json() : Promise.reject())
        .then(() => { setAuth({ token, user }); })
        .catch(() => { localStorage.removeItem('rkp_token'); localStorage.removeItem('rkp_user'); })
        .finally(() => setAuthChecked(true));
    } else {
      setAuthChecked(true);
    }
  }, []);

  function handleLogin(token, user) {
    localStorage.setItem('rkp_token', token);
    localStorage.setItem('rkp_user', JSON.stringify(user));
    setAuth({ token, user });
  }

  function handleLogout() {
    localStorage.removeItem('rkp_token');
    localStorage.removeItem('rkp_user');
    setAuth(null);
    setTab('dashboard');
  }

  const isAdmin = auth?.user?.role === 'admin';
  const TABS = ALL_TABS.filter((t) => t.roles.includes(auth?.user?.role));

  function loadEntities() {
    fetch('/api/entities').then((r) => r.json()).then(setEntities).catch(console.error);
  }
  function loadRisks() {
    fetch('/api/mandays').then((r) => r.json()).then(setRisks).catch(console.error);
  }
  function loadRabs(year) {
    fetch(`/api/rab?ta=${year}`).then((r) => r.json()).then(setRabs).catch(console.error);
  }

  useEffect(() => { if (auth) { loadEntities(); loadRisks(); } }, [auth]);
  useEffect(() => { if (auth) { loadRabs(ta); } }, [auth, ta]);

  function deleteEntity(type, id, name) {
    setDeleteEntityTarget({ type, id, name });
  }

  async function confirmDeleteEntity() {
    if (!deleteEntityTarget) return;
    const { type, id } = deleteEntityTarget;
    setDeletingEntity(true);
    try {
      await fetch(`/api/entities/${type}/${id}`, { method: 'DELETE' });
      setEntities((s) => s.filter((e) => !(e.id === id && e.jenis_pemeriksaan === type)));
      setRisks((s) => s.filter((r) => !(r.entity_id === id && r.entity_type === type)));
      setRabs((s) => s.filter((r) => !(r.id === id && r.entity_type === type)));
      setDeleteEntityTarget(null);
    } finally {
      setDeletingEntity(false);
    }
  }

  async function deleteRisk(type, id) {
    if (!window.confirm('Hapus data mandays ini?')) return;
    await fetch(`/api/mandays/${type}/${id}`, { method: 'DELETE' });
    setRisks((s) => s.filter((r) => !(r.id === id && r.entity_type === type)));
  }


  // Belum selesai cek token
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1e40af 45%, #312e81 100%)' }}>
        <svg className="animate-spin text-white" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
      </div>
    );
  }

  if (!auth) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50">
      {/* Header + Tab Navigation */}
      <header className="shrink-0 shadow-lg" style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1e40af 45%, #312e81 100%)' }}>
        {/* Top bar */}
        <div className="max-w-screen-2xl mx-auto px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div>
              <h1 className="text-[15px] font-bold tracking-tight leading-tight text-white">Aplikasi Penyusunan RKP</h1>
              <p className="text-blue-200 text-[11px] leading-tight">BPK Perwakilan Provinsi NTB — Rencana Kerja Pemeriksaan</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-blue-200 tabular-nums">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>

            {/* TA Selector */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.12)' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <span className="text-[11px] text-blue-200 font-medium">TA</span>
              <select
                value={ta}
                onChange={(e) => setTa(Number(e.target.value))}
                className="bg-transparent text-white text-[13px] font-bold border-none outline-none cursor-pointer"
                style={{ colorScheme: 'dark' }}
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y} style={{ background: '#1e3a8a' }}>{y}</option>
                ))}
              </select>
            </div>

            {/* Info user */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.12)' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <span className="text-[12px] text-white font-medium">{auth.user.username}</span>
              <span className={cn(
                'text-[10px] px-1.5 py-0.5 rounded font-semibold',
                isAdmin ? 'bg-amber-400 text-amber-900' : 'bg-sky-400/30 text-sky-200'
              )}>
                {isAdmin ? 'Admin' : 'User'}
              </span>
            </div>

            <button
              onClick={() => setShowPanduan(true)}
              title="Panduan Penggunaan"
              className="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-[13px] leading-none transition-all hover:scale-110"
              style={{ background: 'rgba(255,255,255,0.2)' }}
            >
              ?
            </button>

            {/* Tombol logout */}
            <button
              onClick={handleLogout}
              title="Keluar"
              className="w-7 h-7 rounded-full flex items-center justify-center text-white transition-all hover:scale-110 hover:bg-red-500/40"
              style={{ background: 'rgba(255,255,255,0.15)' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-screen-2xl mx-auto px-6">
          <nav className="flex gap-0">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); if (t.id !== 'rab') { setSelectedRab(null); setShowMasterTarif(false); } }}
                className={cn(
                  'px-5 py-2.5 text-[13px] font-medium border-b-2 transition-all duration-150',
                  tab === t.id
                    ? 'border-sky-300 text-white bg-white/10 rounded-t-md'
                    : 'border-transparent text-blue-200 hover:text-white hover:bg-white/10 hover:border-blue-300/50 hover:rounded-t-md'
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 min-h-0 overflow-hidden px-6 py-1">
        {tab === 'dashboard' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <DashboardRAB risks={risks} entities={entities} ta={ta} />
          </div>
        )}

        {tab === 'entitas' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <Risiko
            entities={entities}
            ta={ta}
            onDelete={deleteEntity}
            onAdd={() => setShowEntityModal(true)}
            onEdit={(e) => setEditEntity(e)}
            onEditSkor={(e) => setScoreEntity(e)}
          />
          </div>
        )}

        {tab === 'risiko' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <RiskTable risks={risks} onDelete={deleteRisk} />
          </div>
        )}

        {tab === 'rab' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            {showMasterTarif ? (
              <MasterTarif ta={ta} onBack={() => setShowMasterTarif(false)} />
            ) : selectedRab ? (
              <RABDetail
                entityType={selectedRab.entity_type}
                entityId={selectedRab.id}
                entityName={selectedRab.entity_name}
                entityEntitas={selectedRab.nama_entitas}
                ta={ta}
                onBack={() => { setSelectedRab(null); loadRabs(ta); }}
              />
            ) : (
              <RABTable
                rabs={rabs}
                ta={ta}
                onSelect={setSelectedRab}
                onMasterTarif={isAdmin ? () => setShowMasterTarif(true) : null}
              />
            )}
          </div>
        )}

        {tab === 'upload' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <RiskUpload onUploaded={() => { loadEntities(); loadRisks(); loadRabs(); }} />
          </div>
        )}
      </main>

      {/* Modal Panduan */}
      {showPanduan && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPanduan(false); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <Panduan onClose={() => setShowPanduan(false)} />
          </div>
        </div>
      )}

      {/* Modal Edit Entitas */}
      {editEntity && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setEditEntity(null); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <EntityEditModal
              entity={editEntity}
              onSaved={() => { setEditEntity(null); loadEntities(); loadRabs(ta); }}
              onToggle={() => { setEditEntity(null); loadEntities(); loadRabs(ta); }}
              onClose={() => setEditEntity(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Edit Skor */}
      {scoreEntity && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setScoreEntity(null); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <EntityScoreModal
              entity={scoreEntity}
              onSaved={(updated) => {
                setEntities((s) => s.map((en) =>
                  en.id === updated.id && en.jenis_pemeriksaan === updated.jenis_pemeriksaan ? updated : en
                ));
                setScoreEntity(null);
              }}
              onClose={() => setScoreEntity(null)}
            />
          </div>
        </div>
      )}

      {/* Modal Tambah Entitas */}
      {showEntityModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowEntityModal(false); }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <EntityForm
              onCreated={(en) => {
                setEntities((s) => [...s, en]);
                setShowEntityModal(false);
              }}
              onClose={() => setShowEntityModal(false)}
            />
          </div>
        </div>
      )}

      {/* Konfirmasi Hapus Entitas */}
      <ConfirmDialog
        open={!!deleteEntityTarget}
        title="Hapus Entitas"
        message={deleteEntityTarget ? `Data "${deleteEntityTarget.name}" akan dihapus permanen dan tidak dapat dikembalikan.` : ''}
        confirmLabel="Ya, Hapus"
        loading={deletingEntity}
        onConfirm={confirmDeleteEntity}
        onCancel={() => setDeleteEntityTarget(null)}
      />
    </div>
  );
}
