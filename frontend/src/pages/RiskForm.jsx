import { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select } from '../components/ui/select';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { manPendahuluan as calcManMin, manTerinci as calcManMaks } from '../lib/scoring';

const BADGE_VARIANT = {
  'Sangat Tinggi': 'sangat-tinggi',
  Tinggi: 'tinggi',
  Sedang: 'sedang',
  Rendah: 'rendah',
};

export default function RiskForm({ entities, onCreated }) {
  // compositeKey = "${jenis_pemeriksaan}-${id}" to avoid ID collisions across tables
  const [compositeKey, setCompositeKey] = useState('');
  const [manMin, setManMin] = useState('');
  const [manMax, setManMax] = useState('');
  const [daysMin, setDaysMin] = useState('60');
  const [daysMax, setDaysMax] = useState('90');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (entities?.length && !compositeKey) {
      const first = entities[0];
      setCompositeKey(`${first.jenis_pemeriksaan}-${first.id}`);
    }
  }, [entities]);

  const selectedEntity = entities.find(
    (e) => `${e.jenis_pemeriksaan}-${e.id}` === compositeKey
  );
  const cat = selectedEntity?.category || '';

  // Auto-fill man dari rumus kategori saat entitas berubah
  useEffect(() => {
    if (cat) {
      setManMin(String(calcManMin(cat)));
      setManMax(String(calcManMaks(cat)));
    } else {
      setManMin('');
      setManMax('');
    }
  }, [cat]);

  const mandaysMin = (Number(manMin) || 0) * (Number(daysMin) || 0);
  const mandaysMaks = (Number(manMax) || 0) * (Number(daysMax) || 0);

  async function submit(e) {
    e.preventDefault();
    if (!compositeKey) return;
    setLoading(true);
    const type = selectedEntity?.jenis_pemeriksaan?.toLowerCase() || 'lkpd';
    const res = await fetch(`/api/mandays/${type}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity_id: selectedEntity?.id,
        man_min: Number(manMin) || 0,
        man_max: Number(manMax) || 0,
        days_min: Number(daysMin) || 0,
        days_max: Number(daysMax) || 0,
      }),
    });
    setLoading(false);
    if (res.ok) {
      onCreated && onCreated(await res.json());
    } else {
      alert('Gagal menyimpan mandays');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tambah Mandays</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">

          <div className="space-y-1">
            <Label>Entitas</Label>
            <Select value={compositeKey} onChange={(e) => setCompositeKey(e.target.value)} required>
              <option value="">-- Pilih Entitas --</option>
              {entities.map((en) => (
                <option key={`${en.jenis_pemeriksaan}-${en.id}`} value={`${en.jenis_pemeriksaan}-${en.id}`}>
                  {en.name} [{(en.jenis_pemeriksaan || '').toUpperCase()}]
                </option>
              ))}
            </Select>
          </div>

          {/* Kategori dari entitas (read-only) */}
          {selectedEntity && (
            <div className="flex items-center justify-between bg-primary/10 rounded-md px-3 py-2.5 border border-primary/20">
              <div>
                <p className="text-xs text-muted-foreground">Total Score</p>
                <p className="font-bold text-primary text-xl leading-tight">
                  {selectedEntity.total_score ?? '-'}
                </p>
              </div>
              {cat
                ? <Badge variant={BADGE_VARIANT[cat] || 'outline'} className="text-sm px-3 py-1">{cat}</Badge>
                : <span className="text-xs text-muted-foreground">Belum ada kategori</span>
              }
            </div>
          )}

          <Separator />
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Man &amp; Days</p>

          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Man — Min', val: manMin,  set: setManMin },
              { label: 'Man — Maks',     val: manMax,  set: setManMax },
              { label: 'Days — Min',val: daysMin, set: setDaysMin },
              { label: 'Days — Maks',    val: daysMax, set: setDaysMax },
            ].map(({ label, val, set }) => (
              <div key={label} className="space-y-1">
                <Label>{label}</Label>
                <Input type="number" value={val} onChange={(ex) => set(ex.target.value)} min="0" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex justify-between bg-teal-50 rounded px-3 py-1.5 text-xs border border-teal-100">
              <span className="text-teal-700">Mandays Min</span>
              <strong className="text-teal-900">{mandaysMin}</strong>
            </div>
            <div className="flex justify-between bg-violet-50 rounded px-3 py-1.5 text-xs border border-violet-100">
              <span className="text-violet-700">Mandays Maks</span>
              <strong className="text-violet-900">{mandaysMaks}</strong>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading || !compositeKey}>
            {loading ? 'Menyimpan...' : 'Simpan Mandays'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

