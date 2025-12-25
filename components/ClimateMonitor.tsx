import React, { useState, useMemo, useEffect } from 'react';
import { Facility, Boiler, Room, SensorStatus } from '../types';
import { GET_MFYS } from '../constants';
import { ChevronDown, Thermometer, AlertTriangle, Building2, Flame, Settings, X, Save, ArrowDownRight, ArrowUp, ArrowDown, Filter, RotateCcw, Zap, Sparkles, BarChart, Info, Wind, CloudFog, Plus, Trash2, Check, MapPin, Leaf } from 'lucide-react';

interface ClimateMonitorProps {
  facilities: Facility[];
  activeMFY?: string; 
  globalFilter?: string | null;
  onAddFacility?: (facility: Facility) => void;
  cityName?: string;
}

interface TempConfig {
  roomMin: number;
  roomMax: number;
  boilerMin: number;
  boilerMax: number;
}

type FacilityTypeFilter = 'ALL' | 'SCHOOL' | 'KINDERGARTEN' | 'HOSPITAL';

// Types for form state to handle partial/draft data
type DraftRoom = Partial<Room>;
type DraftBoiler = Partial<Omit<Boiler, 'connectedRooms'>> & { connectedRooms: DraftRoom[] };
type DraftFacility = Omit<Partial<Facility>, 'boilers'> & { boilers: DraftBoiler[] };

const Sparkline = ({ data, color, height = 20 }: { data: number[], color: string, height?: number }) => {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 60;
  
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const ClimateMonitor: React.FC<ClimateMonitorProps> = ({ facilities, activeMFY = 'ALL', globalFilter, onAddFacility, cityName = "Farg'ona" }) => {
  const [expandedFacility, setExpandedFacility] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FacilityTypeFilter>('ALL');
  const [showDetailModal, setShowDetailModal] = useState<Facility | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [showSettings, setShowSettings] = useState(false);
  const defaultConfig: TempConfig = { roomMin: 18, roomMax: 24, boilerMin: 60, boilerMax: 85 };
  const [config, setConfig] = useState<TempConfig>(defaultConfig);
  const [tempConfig, setTempConfig] = useState<TempConfig>(config);
  
  // AI Optimization State
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationScore, setOptimizationScore] = useState(0); // 0-100
  const [energySaved, setEnergySaved] = useState(0);

  const availableMfys = useMemo(() => GET_MFYS(cityName), [cityName]);

  // New Facility Form State
  const [newFacility, setNewFacility] = useState<DraftFacility>({
      name: '',
      type: 'SCHOOL',
      mfy: availableMfys[0],
      boilers: []
  });

  useEffect(() => {
     if (globalFilter === 'CRITICAL') setActiveFilter('ALL');
  }, [globalFilter]);

  const openSettings = () => { setTempConfig(config); setShowSettings(true); };
  const saveSettings = () => { setConfig(tempConfig); setShowSettings(false); };
  const resetSettings = () => { setTempConfig(defaultConfig); };

  const getStatusColor = (val: number, min: number, max: number) => {
    if (val >= min && val <= max) return 'OK';
    const diffMin = min - val;
    const diffMax = val - max;
    const deviation = Math.max(diffMin, diffMax);
    if (deviation <= 3) return 'WARNING';
    return 'CRITICAL';
  };

  const getDirection = (val: number, min: number, max: number) => {
     if (val > max) return 'HIGH';
     if (val < min) return 'LOW';
     return 'NORMAL';
  };

  // AI Optimization Logic
  const handleOptimize = () => {
      setIsOptimizing(true);
      setOptimizationScore(0);
      
      let progress = 0;
      const interval = setInterval(() => {
          progress += 5;
          setOptimizationScore(progress);
          if (progress >= 100) {
              clearInterval(interval);
              setIsOptimizing(false);
              setEnergySaved(prev => prev + 12.5); // Mock savings
              alert("Tizim muvaffaqiyatli optimizatsiya qilindi! Kutilayotgan tejamkorlik: 12.5%");
          }
      }, 100);
  };

  const processedFacilities = useMemo(() => {
    // Filter by MFY first
    const mfyFiltered = activeMFY === 'ALL' ? facilities : facilities.filter(f => f.mfy === activeMFY);

    const withStatus = mfyFiltered.map(f => {
       let hasCritical = false;
       let hasWarning = false;
       f.boilers.forEach(b => {
          const s = getStatusColor(b.temperature, config.boilerMin, config.boilerMax);
          if (s === 'CRITICAL') hasCritical = true;
          if (s === 'WARNING') hasWarning = true;
          b.connectedRooms.forEach(r => {
             const rs = getStatusColor(r.temperature, config.roomMin, config.roomMax);
             if (rs === 'CRITICAL') hasCritical = true;
             if (rs === 'WARNING') hasWarning = true;
          });
       });
       const severityScore = hasCritical ? 3 : hasWarning ? 2 : 1;
       return { ...f, severityScore, hasCritical, hasWarning };
    });

    return withStatus.filter(f => activeFilter === 'ALL' || f.type === activeFilter)
                     .sort((a, b) => b.severityScore - a.severityScore);
  }, [facilities, config, activeFilter, activeMFY]);

  // --- ADD FACILITY LOGIC ---
  const handleAddBoiler = () => {
      setNewFacility(prev => ({
          ...prev,
          boilers: [...(prev.boilers || []), { name: `Qozonxona #${(prev.boilers?.length || 0) + 1}`, targetTemp: 75, connectedRooms: [] }]
      }));
  };

  const handleRemoveBoiler = (idx: number) => {
      setNewFacility(prev => ({
          ...prev,
          boilers: prev.boilers?.filter((_, i) => i !== idx)
      }));
  };

  const handleBoilerChange = (idx: number, field: string, value: any) => {
      setNewFacility(prev => ({
          ...prev,
          boilers: prev.boilers?.map((b, i) => i === idx ? { ...b, [field]: value } : b)
      }));
  };

  const handleAddRoom = (boilerIdx: number) => {
      setNewFacility(prev => ({
          ...prev,
          boilers: prev.boilers?.map((b, i) => i === boilerIdx ? {
              ...b,
              connectedRooms: [...(b.connectedRooms || []), { name: `Xona ${(b.connectedRooms?.length || 0) + 101}`, targetTemp: 22 }]
          } : b)
      }));
  };

  const handleRemoveRoom = (boilerIdx: number, roomIdx: number) => {
      setNewFacility(prev => ({
          ...prev,
          boilers: prev.boilers?.map((b, i) => i === boilerIdx ? {
              ...b,
              connectedRooms: b.connectedRooms?.filter((_, ri) => ri !== roomIdx)
          } : b)
      }));
  };

  const handleRoomChange = (boilerIdx: number, roomIdx: number, field: string, value: any) => {
      setNewFacility(prev => ({
          ...prev,
          boilers: prev.boilers?.map((b, i) => i === boilerIdx ? {
              ...b,
              connectedRooms: b.connectedRooms?.map((r, ri) => ri === roomIdx ? { ...r, [field]: value } : r)
          } : b)
      }));
  };

  const submitNewFacility = () => {
      if (!newFacility.name || !onAddFacility) return;
      
      const fullFacility: Facility = {
          id: `F-NEW-${Date.now()}`,
          name: newFacility.name,
          type: newFacility.type as any,
          mfy: newFacility.mfy || availableMfys[0],
          overallStatus: SensorStatus.OPTIMAL,
          energyUsage: 0,
          efficiencyScore: 100,
          managerName: "Yangi Boshqaruvchi",
          lastMaintenance: "Hozirgina",
          history: [],
          boilers: (newFacility.boilers || []).map((b, bi) => ({
              id: `B-NEW-${Date.now()}-${bi}`,
              name: b.name || 'Qozonxona',
              targetTemp: b.targetTemp || 75,
              temperature: b.targetTemp || 75, 
              status: SensorStatus.OPTIMAL,
              trend: [75, 75, 75],
              deviceHealth: { batteryLevel: 100, signalStrength: 100, lastPing: 'Hozir', firmwareVersion: 'v1.0', isOnline: true },
              connectedRooms: (b.connectedRooms || []).map((r, ri) => ({
                  id: `R-NEW-${Date.now()}-${bi}-${ri}`,
                  name: r.name || 'Xona',
                  targetTemp: r.targetTemp || 22,
                  temperature: r.targetTemp || 22, 
                  status: SensorStatus.OPTIMAL,
                  trend: [22, 22, 22]
              }))
          }))
      };

      onAddFacility(fullFacility);
      setShowAddModal(false);
      setNewFacility({ name: '', type: 'SCHOOL', mfy: availableMfys[0], boilers: [] }); 
  };

  return (
    <div className="h-full flex flex-col bg-white/40 relative">
       {/* Header */}
       <div className="p-5 border-b border-white/50 bg-white/30 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-700 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[10px] bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/20">
                  <Thermometer size={16} />
              </div>
              Issiqlik Tizimi
            </h2>
            <div className="flex gap-2">
                {/* AI Optimization Button */}
                <button 
                    onClick={handleOptimize} 
                    disabled={isOptimizing}
                    className={`h-8 px-3 rounded-full text-white flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 text-[10px] font-bold ${isOptimizing ? 'bg-slate-400' : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700'}`}
                    title="AI Orqali Optimallash"
                >
                    {isOptimizing ? (
                        <>
                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            {optimizationScore}%
                        </>
                    ) : (
                        <><Leaf size={14}/> AI Smart Eco</>
                    )}
                </button>

                <button onClick={() => setShowAddModal(true)} className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95" title="Yangi Ob'ekt Qo'shish"><Plus size={18}/></button>
                <button onClick={openSettings} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-white border border-white flex items-center justify-center transition-all text-slate-500 hover:text-blue-600 shadow-sm"><Settings size={18} /></button>
            </div>
          </div>

          <div className="flex justify-between items-end">
              <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1">
                 {[ { id: 'ALL', label: 'Barchasi' }, { id: 'SCHOOL', label: 'Maktab' }, { id: 'KINDERGARTEN', label: "Bog'cha" }, { id: 'HOSPITAL', label: 'Shifoxona' } ].map((filter) => (
                    <button key={filter.id} onClick={() => setActiveFilter(filter.id as FacilityTypeFilter)} className={`px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all border ${activeFilter === filter.id ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white/50 text-slate-600 border-white hover:bg-white'}`}>{filter.label}</button>
                 ))}
              </div>
              {energySaved > 0 && (
                  <div className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100 animate-pulse">
                      Tejaldi: {energySaved}%
                  </div>
              )}
          </div>
      </div>

      {/* Main List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth custom-scrollbar">
        {processedFacilities.length === 0 ? (
            <div className="text-center py-10 opacity-50">
                <Building2 size={32} className="mx-auto mb-2 text-slate-400"/>
                <p className="text-xs font-bold text-slate-500">Bu mahallada muassasalar topilmadi</p>
            </div>
        ) : (
            processedFacilities.map((facility) => {
            const isExpanded = expandedFacility === facility.id;
            const { hasCritical, hasWarning } = facility;
            let cardStyle = "bg-white/60 border-white/60 hover:bg-white/80";
            
            if (hasCritical) { cardStyle = "bg-white/90 border-red-200 shadow-[0_0_15px_rgba(239,68,68,0.15)] order-1"; } 
            else if (hasWarning) { cardStyle = "bg-white/80 border-amber-200 order-2"; } 
            else { cardStyle = "bg-white/60 border-white/60 order-3"; if (isExpanded) { cardStyle = "bg-white/90 border-blue-200 ring-4 ring-blue-500/5"; } }

            return (
                <div key={facility.id} className={`rounded-[20px] border shadow-sm overflow-hidden transition-all duration-500 ${cardStyle}`}>
                <div className="flex items-center justify-between p-4 cursor-pointer ios-btn-press" onClick={(e) => { e.stopPropagation(); setExpandedFacility(isExpanded ? null : facility.id); }}>
                    <div className="flex items-center gap-2">
                        <div>
                            <h3 className="font-bold text-sm text-slate-800 hover:text-blue-600 transition-colors" onClick={(e) => {e.stopPropagation(); setShowDetailModal(facility)}}>{facility.name}</h3>
                            <div className="flex items-center gap-3 mt-0.5">
                                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wide opacity-80">{facility.type === 'SCHOOL' ? 'Maktab' : facility.type === 'HOSPITAL' ? 'Shifoxona' : "Bog'cha"}</p>
                                <span className="text-[10px] font-bold text-blue-500 flex items-center gap-1 bg-blue-50 px-1.5 rounded"><MapPin size={10}/> {facility.mfy}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                    {hasCritical && <div className="px-2 py-1 bg-red-100 text-red-600 rounded-md text-[10px] font-bold animate-pulse">DIQQAT</div>}
                    {!hasCritical && hasWarning && <div className="px-2 py-1 bg-amber-100 text-amber-600 rounded-md text-[10px] font-bold">OGOHLANTIRISH</div>}
                    {!hasCritical && !hasWarning && <div className="px-2 py-1 bg-emerald-100 text-emerald-600 rounded-md text-[10px] font-bold">NORMADA</div>}
                    <ChevronDown size={16} className={`text-slate-400 transition-transform duration-500 ${isExpanded ? 'rotate-180' : ''}`} />
                    </div>
                </div>

                <div className={`transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-hidden ${isExpanded ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="p-4 pt-0 space-y-4">
                    {facility.boilers.map((boiler) => {
                        const bStatus = getStatusColor(boiler.temperature, config.boilerMin, config.boilerMax);
                        const bDirection = getDirection(boiler.temperature, config.boilerMin, config.boilerMax);
                        let boilerClass = "bg-slate-100/50 border-slate-200 text-slate-700";
                        let flameColor = "text-orange-500";
                        let sparkColor = "#94a3b8";
                        
                        if (bStatus === 'CRITICAL') { boilerClass = "bg-red-500 text-white border-red-600 shadow-md shadow-red-500/20"; flameColor = "text-white animate-pulse"; sparkColor = "#fff"; } 
                        else if (bStatus === 'WARNING') { boilerClass = "bg-amber-100 text-amber-900 border-amber-200"; flameColor = "text-amber-600"; sparkColor = "#d97706"; } 
                        else { boilerClass = "bg-white text-slate-800 border-slate-200 shadow-sm"; flameColor = "text-blue-500"; sparkColor = "#3b82f6"; }

                        return (
                            <div key={boiler.id} className="rounded-[18px] p-2 bg-slate-50/50 border border-slate-100">
                            <div className={`rounded-[14px] p-3 border mb-3 flex items-center justify-between transition-colors ${boilerClass}`}>
                                <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${bStatus === 'CRITICAL' ? 'bg-white/20' : 'bg-slate-100'}`}><Flame size={18} className={flameColor} /></div>
                                <div><span className="block font-bold text-xs">{boiler.name}</span></div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="opacity-70"><Sparkline data={boiler.trend || []} color={sparkColor} /></div>
                                    <div className="flex items-center gap-2">
                                    {bDirection === 'HIGH' && <div className={`p-1 rounded-full ${bStatus === 'CRITICAL' ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'}`}><ArrowUp size={14} strokeWidth={3} /></div>}
                                    {bDirection === 'LOW' && <div className={`p-1 rounded-full ${bStatus === 'CRITICAL' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}><ArrowDown size={14} strokeWidth={3} /></div>}
                                    <div className={`px-3 py-1 rounded-[10px] text-sm font-bold flex items-center gap-1 ${bStatus === 'CRITICAL' ? 'bg-white/20' : 'bg-slate-100'}`}>{boiler.temperature}°C</div>
                                    </div>
                                </div>
                            </div>
                            <div className="px-2 mb-2 flex items-center gap-2"><ArrowDownRight size={14} className="text-slate-300" /><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ulanga Xonalar</span></div>
                            <div className="grid grid-cols-2 gap-2">
                                {boiler.connectedRooms.map((room) => {
                                    const rStatus = getStatusColor(room.temperature, config.roomMin, config.roomMax);
                                    const rDirection = getDirection(room.temperature, config.roomMin, config.roomMax);
                                    let roomClass = "bg-white text-slate-600 border-slate-200 hover:border-blue-300";
                                    let tempClass = "text-slate-800";
                                    let rSparkColor = "#94a3b8";
                                    if (rStatus === 'CRITICAL') { roomClass = "bg-red-50 text-red-800 border-red-200 shadow-sm shadow-red-500/10"; tempClass = "text-red-600"; rSparkColor = "#dc2626"; } 
                                    else if (rStatus === 'WARNING') { roomClass = "bg-amber-50 text-amber-800 border-amber-200"; tempClass = "text-amber-600"; rSparkColor = "#d97706"; } 
                                    else { roomClass = "bg-white text-slate-600 border-slate-200"; tempClass = "text-emerald-600"; rSparkColor = "#10b981"; }
                                    return (
                                    <div key={room.id} className={`p-3 rounded-[12px] border flex justify-between items-center transition-all ${roomClass}`}>
                                        <div className="flex flex-col"><span className="text-[10px] font-bold opacity-70 mb-0.5">{room.name}</span><div className="h-4 w-12 opacity-60"><Sparkline data={room.trend || []} color={rSparkColor} height={15} /></div></div>
                                        <div className="flex items-center gap-1.5">
                                            {rDirection === 'HIGH' && <ArrowUp size={12} className="text-red-500" strokeWidth={3} />}
                                            {rDirection === 'LOW' && <ArrowDown size={12} className="text-blue-500" strokeWidth={3} />}
                                            <div className={`text-sm font-bold ${tempClass}`}>{room.temperature}°</div>
                                        </div>
                                    </div>
                                    )
                                })}
                            </div>
                            </div>
                        );
                    })}
                    </div>
                </div>
                </div>
            );
            })
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-[100] bg-slate-900/20 backdrop-blur-sm flex items-center justify-center p-6">
           <div className="bg-white/95 backdrop-blur-xl p-5 rounded-[24px] shadow-2xl border border-white w-full max-w-sm">
              <div className="flex justify-between items-center mb-5"><h3 className="font-bold text-slate-800 flex items-center gap-2"><Settings size={18} className="text-blue-600" /> Normal Harorat</h3><button onClick={() => setShowSettings(false)} className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-red-500"><X size={18} /></button></div>
              <div className="space-y-4">
                 <div className="bg-slate-50 p-4 rounded-[16px] border border-slate-100">
                    <div className="flex items-center gap-2 mb-3 text-slate-700"><Building2 size={16} className="text-blue-500" /><span className="text-xs font-bold uppercase tracking-wide">Xonalar (°C)</span></div>
                    <div className="flex items-center gap-3">
                       <div className="flex-1"><label className="text-[9px] font-bold text-slate-400 ml-1">MIN</label><input type="number" value={tempConfig.roomMin} onChange={(e) => setTempConfig({...tempConfig, roomMin: Number(e.target.value)})} className="w-full bg-white border border-slate-200 rounded-[10px] px-3 py-2 text-sm font-bold text-center outline-none"/></div>
                       <div className="w-4 h-0.5 bg-slate-300 rounded-full mt-4"></div>
                       <div className="flex-1"><label className="text-[9px] font-bold text-slate-400 ml-1">MAX</label><input type="number" value={tempConfig.roomMax} onChange={(e) => setTempConfig({...tempConfig, roomMax: Number(e.target.value)})} className="w-full bg-white border border-slate-200 rounded-[10px] px-3 py-2 text-sm font-bold text-center outline-none"/></div>
                    </div>
                 </div>
                 <div className="bg-slate-50 p-4 rounded-[16px] border border-slate-100">
                    <div className="flex items-center gap-2 mb-3 text-slate-700"><Flame size={16} className="text-orange-500" /><span className="text-xs font-bold uppercase tracking-wide">Qozonxonalar (°C)</span></div>
                    <div className="flex items-center gap-3">
                       <div className="flex-1"><label className="text-[9px] font-bold text-slate-400 ml-1">MIN</label><input type="number" value={tempConfig.boilerMin} onChange={(e) => setTempConfig({...tempConfig, boilerMin: Number(e.target.value)})} className="w-full bg-white border border-slate-200 rounded-[10px] px-3 py-2 text-sm font-bold text-center outline-none"/></div>
                       <div className="w-4 h-0.5 bg-slate-300 rounded-full mt-4"></div>
                       <div className="flex-1"><label className="text-[9px] font-bold text-slate-400 ml-1">MAX</label><input type="number" value={tempConfig.boilerMax} onChange={(e) => setTempConfig({...tempConfig, boilerMax: Number(e.target.value)})} className="w-full bg-white border border-slate-200 rounded-[10px] px-3 py-2 text-sm font-bold text-center outline-none"/></div>
                    </div>
                 </div>
              </div>
              <div className="mt-5 space-y-2">
                 <button onClick={saveSettings} className="w-full py-3 bg-slate-900 text-white rounded-[14px] font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-800"><Save size={16} /> Saqlash</button>
                 <button onClick={resetSettings} className="w-full py-2 text-slate-400 text-xs font-bold hover:text-slate-600 flex items-center justify-center gap-1.5"><RotateCcw size={12} /> Asl holiga qaytarish</button>
              </div>
           </div>
        </div>
      )}

      {/* Add New Facility Modal */}
      {showAddModal && (
          <div className="absolute inset-0 z-[160] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-200">
              <div className="bg-white w-full max-w-3xl h-[85vh] rounded-[24px] shadow-2xl flex flex-col overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Building2 className="text-blue-600" /> Yangi Ob'ekt Qo'shish</h3>
                      <button onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400"><X size={18}/></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 custom-scrollbar">
                      <div className="space-y-6">
                          {/* Facility Info */}
                          <div className="bg-white p-5 rounded-[20px] shadow-sm border border-slate-100">
                              <h4 className="text-xs font-bold text-slate-400 uppercase mb-4">Asosiy Ma'lumotlar</h4>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Muassasa Nomi</label>
                                      <input type="text" value={newFacility.name} onChange={(e) => setNewFacility({...newFacility, name: e.target.value})} placeholder="Masalan: 5-Maktab" className="w-full bg-slate-50 border border-slate-200 rounded-[12px] px-4 py-2.5 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Muassasa Turi</label>
                                      <select value={newFacility.type} onChange={(e) => setNewFacility({...newFacility, type: e.target.value as any})} className="w-full bg-slate-50 border border-slate-200 rounded-[12px] px-4 py-2.5 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                          <option value="SCHOOL">Maktab</option>
                                          <option value="KINDERGARTEN">Bog'cha</option>
                                          <option value="HOSPITAL">Shifoxona</option>
                                      </select>
                                  </div>
                                  <div className="col-span-2">
                                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">MFY (Joylashuvi)</label>
                                      <select value={newFacility.mfy} onChange={(e) => setNewFacility({...newFacility, mfy: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-[12px] px-4 py-2.5 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                          {availableMfys.map(mfy => (
                                              <option key={mfy} value={mfy}>{mfy}</option>
                                          ))}
                                      </select>
                                  </div>
                              </div>
                          </div>

                          {/* Boilers Builder */}
                          <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                  <h4 className="text-xs font-bold text-slate-400 uppercase">Qozonxonalar va Xonalar</h4>
                                  <button onClick={handleAddBoiler} className="text-[10px] font-bold bg-orange-100 text-orange-600 px-3 py-1.5 rounded-full hover:bg-orange-200 flex items-center gap-1"><Plus size={12}/> Qozonxona Qo'shish</button>
                              </div>
                              
                              {newFacility.boilers?.length === 0 && (
                                  <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-[20px] text-slate-400 text-sm font-medium">Hozircha qozonxona yo'q. Yuqoridagi tugmani bosing.</div>
                              )}

                              {newFacility.boilers?.map((boiler, bIdx) => (
                                  <div key={bIdx} className="bg-white rounded-[20px] shadow-sm border border-orange-100 overflow-hidden">
                                      <div className="p-4 bg-orange-50/50 border-b border-orange-100 flex justify-between items-center">
                                          <div className="flex items-center gap-3 flex-1">
                                              <div className="w-8 h-8 rounded-full bg-white text-orange-500 flex items-center justify-center shadow-sm"><Flame size={16}/></div>
                                              <input type="text" value={boiler.name} onChange={(e) => handleBoilerChange(bIdx, 'name', e.target.value)} placeholder="Qozonxona Nomi" className="bg-transparent font-bold text-sm text-slate-800 outline-none placeholder:text-slate-400 w-full" />
                                          </div>
                                          <div className="flex items-center gap-3">
                                              <div className="flex items-center bg-white px-2 py-1 rounded-lg border border-orange-100">
                                                  <span className="text-[9px] font-bold text-slate-400 mr-2">MAQSAD</span>
                                                  <input type="number" value={boiler.targetTemp} onChange={(e) => handleBoilerChange(bIdx, 'targetTemp', parseInt(e.target.value))} className="w-8 text-xs font-bold text-center outline-none" />
                                                  <span className="text-[10px] font-bold text-slate-500">°C</span>
                                              </div>
                                              <button onClick={() => handleRemoveBoiler(bIdx)} className="w-7 h-7 rounded-full hover:bg-red-100 text-red-400 hover:text-red-500 flex items-center justify-center"><Trash2 size={14}/></button>
                                          </div>
                                      </div>
                                      
                                      <div className="p-4 bg-slate-50/30">
                                          <div className="space-y-2">
                                              {boiler.connectedRooms?.map((room, rIdx) => (
                                                  <div key={rIdx} className="flex items-center gap-3 p-2 bg-white rounded-[12px] border border-slate-100 shadow-sm">
                                                      <div className="w-1.5 h-8 bg-blue-400 rounded-full"></div>
                                                      <input type="text" value={room.name} onChange={(e) => handleRoomChange(bIdx, rIdx, 'name', e.target.value)} placeholder="Xona Nomi" className="flex-1 bg-transparent text-xs font-bold text-slate-700 outline-none" />
                                                      <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                                          <Thermometer size={12} className="text-slate-400"/>
                                                          <input type="number" value={room.targetTemp} onChange={(e) => handleRoomChange(bIdx, rIdx, 'targetTemp', parseInt(e.target.value))} className="w-6 bg-transparent text-xs font-bold text-center outline-none"/>
                                                          <span className="text-[9px] text-slate-400">°C</span>
                                                      </div>
                                                      <button onClick={() => handleRemoveRoom(bIdx, rIdx)} className="p-1.5 text-slate-300 hover:text-red-500"><X size={14}/></button>
                                                  </div>
                                              ))}
                                              <button onClick={() => handleAddRoom(bIdx)} className="w-full py-2 border border-dashed border-blue-200 bg-blue-50/50 text-blue-500 rounded-[12px] text-[10px] font-bold hover:bg-blue-100 transition-colors flex items-center justify-center gap-1"><Plus size={12}/> Xona Qo'shish</button>
                                          </div>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>

                  <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-white">
                      <button onClick={() => setShowAddModal(false)} className="px-5 py-2.5 rounded-[12px] font-bold text-xs text-slate-500 hover:bg-slate-100">Bekor Qilish</button>
                      <button onClick={submitNewFacility} disabled={!newFacility.name} className="px-6 py-2.5 rounded-[12px] bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:shadow-none flex items-center gap-2"><Check size={16}/> Saqlash va Kiritish</button>
                  </div>
              </div>
          </div>
      )}

      {/* Detailed Facility Modal (Existing) */}
      {showDetailModal && (
          <div className="absolute inset-0 z-[150] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-white rounded-[32px] w-full max-w-2xl h-[500px] shadow-2xl flex flex-col overflow-hidden relative">
                  <button onClick={() => setShowDetailModal(null)} className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-slate-100 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors"><X size={18}/></button>
                  
                  <div className="h-40 bg-gradient-to-br from-slate-900 to-slate-800 p-6 flex items-end relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full opacity-10 blur-3xl translate-x-10 -translate-y-10"></div>
                      <div className="relative z-10 text-white">
                          <h2 className="text-2xl font-bold mb-1">{showDetailModal.name}</h2>
                          <div className="flex items-center gap-3 text-sm opacity-80">
                             <span className="flex items-center gap-1"><Info size={14}/> ID: {showDetailModal.id}</span>
                             <span className="w-1 h-1 bg-white rounded-full"></span>
                             <span>{showDetailModal.type}</span>
                             <span className="w-1 h-1 bg-white rounded-full"></span>
                             <span className="font-bold">{showDetailModal.mfy}</span>
                          </div>
                      </div>
                  </div>

                  <div className="flex-1 p-6 grid grid-cols-2 gap-6 bg-slate-50">
                      <div className="space-y-4">
                         <div className="bg-white p-4 rounded-[20px] shadow-sm">
                             <h4 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2"><Zap size={14} /> Energiya Pasporti</h4>
                             <div className="flex justify-between items-end mb-2">
                                 <span className="text-3xl font-bold text-slate-800">{showDetailModal.energyUsage} <span className="text-sm font-medium text-slate-400">kVt</span></span>
                                 <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded">+2.4% tejaldi</span>
                             </div>
                             <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden"><div className="h-full bg-blue-500 w-[75%] rounded-full"></div></div>
                         </div>
                      </div>
                      
                      <div className="bg-white p-5 rounded-[24px] shadow-sm border border-slate-100 relative">
                          <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2"><BarChart size={14} /> 12 Soatlik Dinamika</h4>
                          {/* Simulated SVG Chart */}
                          <svg className="w-full h-40 overflow-visible">
                              <polyline 
                                points={showDetailModal.history.map((h, i) => `${(i/11)*240},${100 - (h/1000)*100}`).join(' ')} 
                                fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" 
                              />
                              <path 
                                d={`M0,100 ` + showDetailModal.history.map((h, i) => `L${(i/11)*240},${100 - (h/1000)*100}`).join(' ') + ` L240,100 Z`}
                                fill="rgba(59, 130, 246, 0.1)"
                              />
                          </svg>
                          <div className="flex justify-between mt-2 text-[10px] text-slate-400 font-bold">
                              <span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default ClimateMonitor;