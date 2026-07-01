import { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard';
import DashboardRAB from './pages/DashboardRAB';
import RiskTable from './pages/RiskTable';
import RABTable from './pages/RABTable';
import RABDetail from './pages/RABDetail';
import MasterTarif from './pages/MasterTarif';
import EntityForm from './pages/EntityForm';
import RiskForm from './pages/RiskForm';
import RiskUpload from './pages/RiskUpload';
import Panduan from './pages/Panduan';
import { cn } from './lib/utils';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'entitas', label: 'Risiko' },
  { id: 'risiko', label: 'Mandays' },
  { id: 'rab', label: 'RAB' },
  { id: 'upload', label: 'Upload Excel' },
];

export default function App() {
  const [tab, setTab] = useState('entitas');
  const [entities, setEntities] = useState([]);
  const [risks, setRisks] = useState([]);
  const [rabs, setRabs] = useState([]);
  const [selectedRab, setSelectedRab] = useState(null);   // { entity_type, id, entity_name }
  const [showMasterTarif, setShowMasterTarif] = useState(false);
  const [rabTa, setRabTa] = useState(new Date().getFullYear());
  const [showEntityModal, setShowEntityModal] = useState(false);
  const [showPanduan, setShowPanduan] = useState(false);

  function loadEntities() {
    fetch('/api/entities').then((r) => r.json()).then(setEntities).catch(console.error);
  }
  function loadRisks() {
    fetch('/api/mandays').then((r) => r.json()).then(setRisks).catch(console.error);
  }
  function loadRabs(year) {
    const y = year ?? rabTa;
    fetch(`/api/rab?ta=${y}`).then((r) => r.json()).then(setRabs).catch(console.error);
  }

  useEffect(() => { loadEntities(); loadRisks(); loadRabs(); }, []);

  async function deleteEntity(type, id) {
    if (!window.confirm('Hapus entitas ini?')) return;
    await fetch(`/api/entities/${type}/${id}`, { method: 'DELETE' });
    setEntities((s) => s.filter((e) => !(e.id === id && e.jenis_pemeriksaan === type)));
    setRisks((s) => s.filter((r) => !(r.entity_id === id && r.entity_type === type)));
  }

  async function deleteRisk(type, id) {
    if (!window.confirm('Hapus data mandays ini?')) return;
    await fetch(`/api/mandays/${type}/${id}`, { method: 'DELETE' });
    setRisks((s) => s.filter((r) => !(r.id === id && r.entity_type === type)));
  }


  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50">
      {/* Header */}
      <header className="shrink-0 bg-[hsl(215,28%,17%)] text-white shadow-lg">
        <div className="max-w-screen-2xl mx-auto px-6 py-0 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
              </svg>
            </div>
            <div>
              <h1 className="text-[15px] font-bold tracking-tight leading-tight">Dashboard RKP</h1>
              <p className="text-slate-400 text-[11px] leading-tight">BPK Perwakilan Provinsi NTB — Rencana Kerja Pemeriksaan</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[11px] text-slate-400 tabular-nums">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <button
              onClick={() => setShowPanduan(true)}
              title="Panduan Penggunaan"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white font-bold text-[13px] leading-none transition-colors"
            >
              ?
            </button>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="shrink-0 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-6">
          <nav className="flex gap-0">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); if (t.id !== 'rab') { setSelectedRab(null); setShowMasterTarif(false); } }}
                className={cn(
                  'px-5 py-2.5 text-[13px] font-medium border-b-2 transition-colors',
                  tab === t.id
                    ? 'border-[hsl(215,28%,17%)] text-[hsl(215,28%,17%)] bg-slate-50/70'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 hover:bg-slate-50/50'
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 min-h-0 overflow-hidden px-6 py-1">
        {tab === 'dashboard' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <DashboardRAB risks={risks} entities={entities} />
          </div>
        )}

        {tab === 'entitas' && (
          <div className="h-full max-w-screen-2xl mx-auto">
            <Dashboard entities={entities} onDelete={deleteEntity} onAdd={() => setShowEntityModal(true)} />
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
              <MasterTarif onBack={() => setShowMasterTarif(false)} />
            ) : selectedRab ? (
              <RABDetail
                entityType={selectedRab.entity_type}
                entityId={selectedRab.id}
                entityName={selectedRab.entity_name}
                onBack={() => { setSelectedRab(null); loadRabs(); }}
              />
            ) : (
              <RABTable
                rabs={rabs}
                ta={rabTa}
                onTaChange={(y) => { setRabTa(y); loadRabs(y); }}
                onSelect={setSelectedRab}
                onMasterTarif={() => setShowMasterTarif(true)}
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
    </div>
  );
}
