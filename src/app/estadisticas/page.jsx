'use client'; 
import { useEffect, useMemo, useState } from 'react'; 
import { collection, query, where, getDocs, getCountFromServer, } from 'firebase/firestore'; 
import { db } from '@/lib/firebase/config'; 

/* --------------------------- configuración/tokens --------------------------- */ 
const URGENT_THRESHOLD = 70; 

/* ------------------------------- utilidades -------------------------------- */ 
function startOfDay(d) { 
  const x = new Date(d); 
  x.setHours(0, 0, 0, 0); 
  return x; 
} 

function now() { 
  return new Date(); 
} 

function getRange(filter) { 
  // 7d | 30d | all -> {start: Date|null, end: Date} 
  const end = now(); 
  if (filter === '7d') { 
    const start = new Date(end); 
    start.setDate(end.getDate() - 6); 
    return { start: startOfDay(start), end }; 
  } 
  if (filter === '30d') { 
    const start = new Date(end); 
    start.setDate(end.getDate() - 29); 
    return { start: startOfDay(start), end }; 
  } 
  return { start: null, end }; 
} 

async function safeCount(q) { 
  try { 
    const snap = await getCountFromServer(q); 
    return snap.data().count || 0; 
  } catch { 
    const snap = await getDocs(q); 
    return snap.size || 0; 
  } 
} 

/* ---------------------------- consultas por KPI ---------------------------- */ 
async function countAdoptados(range) { 
  try { 
    const base = collection(db, 'adopciones'); 
    const conds = []; 
    if (range.start) conds.push(where('fechaAdopcion', '>=', range.start)); 
    conds.push(where('fechaAdopcion', '<=', range.end)); 
    return await safeCount(query(base, ...conds)); 
  } catch { 
    return 0; 
  } 
} 

async function countVisitasFund(range) { 
  try { 
    const base = collection(db, 'visitasFundaciones'); 
    const conds = []; 
    if (range.start) conds.push(where('createdAt', '>=', range.start)); 
    conds.push(where('createdAt', '<=', range.end)); 
    return await safeCount(query(base, ...conds)); 
  } catch { 
    return 0; 
  } 
} 

async function countFavoritos(range) {
  try {
    // Primero obtener todos los usuarios
    const usersSnapshot = await getDocs(collection(db, 'usuarios'));
    let totalFavoritos = 0;
    
    // Contar favoritos de cada usuario
    for (const userDoc of usersSnapshot.docs) {
      const favoritosRef = collection(db, 'usuarios', userDoc.id, 'favoritos');
      const conds = [];
      
      if (range.start) conds.push(where('addedAt', '>=', range.start));
      conds.push(where('addedAt', '<=', range.end));
      
      const q = query(favoritosRef, ...conds);
      const count = await safeCount(q);
      totalFavoritos += count;
    }
    
    return totalFavoritos;
  } catch (error) {
    console.error('Error contando favoritos:', error);
    return 0;
  }
} 

async function countUrgentes(range) {
  try {
    const base = collection(db, 'mascotas');
    const conds = [
      // 1. Urgencia mayor o igual al threshold (70)
      where('urgencia', '>=', URGENT_THRESHOLD),
      
      // 2. Excluir animales ya adoptados
      where('estado', 'in', ['en adopcion']),
    ];
    
    // 3. Filtrar por rango de tiempo (usando fechaCreacion)
    if (range.start) conds.push(where('fechaCreacion', '>=', range.start));
    conds.push(where('fechaCreacion', '<=', range.end));
    
    return await safeCount(query(base, ...conds));
  } catch (error) {
    console.error('Error contando urgentes:', error);
    return 0;
  }
}

async function countAccionesFund(range) { 
  try { 
    const base = collection(db, 'acciones'); 
    const conds = [where('actorRol', '==', 'fundacion')]; 
    if (range.start) conds.push(where('createdAt', '>=', range.start)); 
    conds.push(where('createdAt', '<=', range.end)); 
    return await safeCount(query(base, ...conds)); 
  } catch { 
    return 0; 
  } 
} 

async function countInteracciones(range) { 
  try { 
    const base = collection(db, 'interacciones'); 
    const conds = []; 
    if (range.start) conds.push(where('createdAt', '>=', range.start)); 
    conds.push(where('createdAt', '<=', range.end)); 
    return await safeCount(query(base, ...conds)); 
  } catch { 
    return 0; 
  } 
} 

/* --------------------------------- UI bits --------------------------------- */ 
function cx(...arr) { 
  return arr.filter(Boolean).join(' '); 
} 

function StatsCard({ label, value, theme = 'blue' }) { 
  const themeCls = { 
    blue: 'bg-[url("/bluespots.svg")] text-[#FFE68E]', 
    orange: 'bg-[url("/orangespots.svg")] text-[#FFE68E]', 
    light: 'bg-[url("/lightbluespots.svg")] text-[#2B2A55]', 
  }[theme]; 

  return ( 
    <div className={cx( 
      'rounded-2xl p-5 min-h-[110px] bg-cover bg-center border', 
      theme === 'light' ? 'border-[#B6D8FF]' : 'border-transparent', 
      themeCls 
    )}> 
      <div className={cx('text-sm font-semibold', theme === 'light' ? 'text-[#2B2A55]' : 'text-white/90')}> 
        {label} 
      </div> 
      <div className="mt-2 text-4xl font-extrabold leading-none">{value}</div> 
    </div> 
  ); 
} 

export default function EstadisticasPage() { 
  const [filter, setFilter] = useState('7d'); // '7d' | '30d' | 'all' 
  const [loading, setLoading] = useState(false); 
  const [kpi, setKpi] = useState({ 
    adoptados: 0, 
    visitas: 0, 
    favoritos: 0, 
    urgentes: 0, 
    acciones: 0, 
    interacciones: 0, 
  }); 

  const range = useMemo(() => getRange(filter), [filter]); 
  const theme = filter === '7d' ? 'blue' : filter === '30d' ? 'orange' : 'light'; 

  useEffect(() => { 
    let active = true; 
    (async () => { 
      setLoading(true); 
      try { 
        const [ 
          adoptados, 
          visitas, 
          favoritos, 
          urgentes, 
          acciones, 
          interacciones, 
        ] = await Promise.all([ 
          countAdoptados(range), 
          countVisitasFund(range), 
          countFavoritos(range), 
          countUrgentes(range), 
          countAccionesFund(range), 
          countInteracciones(range), 
        ]); 

        if (active) { 
          setKpi({ 
            adoptados, 
            visitas, 
            favoritos, 
            urgentes, 
            acciones, 
            interacciones 
          }); 
        } 
      } catch (error) { 
        console.error('Error cargando estadísticas:', error); 
      } finally { 
        if (active) setLoading(false); 
      } 
    })(); 

    return () => { 
      active = false; 
    }; 
  }, [range]); 

  const downloadReport = () => { 
    const rangeText = filter === 'all' 
      ? 'Histórico' 
      : `${range.start?.toISOString().slice(0,10) || ''} - ${range.end.toISOString().slice(0,10)}`;
    
    const rows = [ 
      ['Rango', rangeText],
      ['Animales adoptados', kpi.adoptados], 
      ['Visitas a las fundaciones', kpi.visitas], 
      ['Animales añadidos a favoritos', kpi.favoritos], 
      ['Animales en adopción urgente', kpi.urgentes], 
      ['Acciones de las fundaciones', kpi.acciones], 
      ['Interacciones con publicaciones', kpi.interacciones], 
    ]; 

    const csv = rows.map(r => r.join(',')).join('\n'); 
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); 
    const url = URL.createObjectURL(blob); 
    const a = document.createElement('a'); 
    a.href = url; 
    const fname = `informe_${filter}_${new Date().toISOString().slice(0,10)}.csv`; 
    a.setAttribute('download', fname); 
    a.click(); 
    URL.revokeObjectURL(url); 
  }; 

  return ( 
    <main className="max-w-6xl mx-auto px-4 py-6"> 
      {/* barra superior */} 
      <div className="flex items-center justify-between gap-4"> 
        <button 
          onClick={downloadReport} 
          className="rounded-full bg-[#F5C676] text-[#2B2A55] px-5 py-2 text-sm font-semibold hover:bg-[#f0b85a] transition cursor-pointer" 
        > 
          Descargar informe 
        </button> 
        
        <div className="flex items-center gap-2"> 
          {[ 
            { id: '7d', label: '7 días' }, 
            { id: '30d', label: '30 días' }, 
            { id: 'all', label: 'Histórico' }, 
          ].map(opt => ( 
            <button 
              key={opt.id} 
              onClick={() => setFilter(opt.id)} 
              className={cx( 
                'rounded-full px-4 py-2 text-sm border transition cursor-pointer', 
                filter === opt.id 
                  ? 'bg-[#6AB9F7] text-[#2B2A55] border-[#6AB9F7]' 
                  : 'bg-white text-[#2B2A55] border-[#B6D8FF] hover:bg-[#F5FAFF]' 
              )} 
            > 
              {opt.label} 
            </button> 
          ))} 
        </div> 
      </div> 

      <h1 className="text-center text-[#D89A4A] text-xl font-bold mt-4 mb-6"> 
        Resumen de la página 
      </h1> 

      {loading ? ( 
        <div className="text-center text-sm text-[#2B2A55] py-10">Cargando…</div> 
      ) : ( 
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"> 
          <StatsCard theme={theme} label="Animales adoptados" value={kpi.adoptados} /> 
          <StatsCard theme={theme} label="Visitas a las fundaciones" value={kpi.visitas} /> 
          <StatsCard theme={theme} label="Animales añadidos a favoritos" value={kpi.favoritos} /> 
          <StatsCard theme={theme} label="Animales en adopción urgente" value={kpi.urgentes} /> 
          <StatsCard theme={theme} label="Acciones de las fundaciones" value={kpi.acciones} /> 
          <StatsCard theme={theme} label="Interacciones con publicaciones" value={kpi.interacciones} /> 
        </section> 
      )} 
    </main> 
  ); 
}