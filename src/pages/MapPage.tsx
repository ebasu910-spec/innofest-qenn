import {useEffect, useMemo, useRef, useState} from 'react';
import L from 'leaflet';
import {Clock, ExternalLink, MapPin, Phone} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {HELP_MAP_LOCATIONS, type HelpLocationSeed} from '../shared/academyAndMapSeed.ts';

export function MapPage() {
  const {language} = useI18n();
  const isKk = language === 'kk';

  const [cityFilter, setCityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string>(HELP_MAP_LOCATIONS[0].id);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const cities = useMemo(() => ['ALL', ...Array.from(new Set(HELP_MAP_LOCATIONS.map((l) => l.city)))], []);

  const filtered = useMemo(() => {
    return HELP_MAP_LOCATIONS.filter((l) => {
      if (cityFilter !== 'ALL' && l.city !== cityFilter) return false;
      if (typeFilter !== 'ALL' && l.type !== typeFilter) return false;
      return true;
    });
  }, [cityFilter, typeFilter]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [48.0196, 66.9237],
      zoom: 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const pinIcon = L.divIcon({
      className: 'custom-kz-pin',
      html: `<div style="width:24px;height:24px;border-radius:9999px;background:#14213D;border:3px solid #F5B301;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    for (const loc of filtered) {
      const marker = L.marker([loc.lat, loc.lng], {icon: pinIcon});
      marker.bindPopup(
        `<strong>${isKk ? loc.nameKk : loc.nameRu}</strong><br/>${isKk ? loc.addressKk : loc.addressRu}<br/>Тел: ${loc.phone}`
      );
      marker.on('click', () => setSelectedId(loc.id));
      marker.addTo(layer);
    }

    if (filtered.length === 1) {
      map.setView([filtered[0].lat, filtered[0].lng], 13);
    } else if (filtered.length > 1) {
      const bounds = L.latLngBounds(filtered.map((l) => [l.lat, l.lng] as [number, number]));
      map.fitBounds(bounds, {padding: [32, 32], maxZoom: 12});
    }
  }, [filtered, isKk]);

  const focusLocation = (loc: HelpLocationSeed) => {
    setSelectedId(loc.id);
    mapInstanceRef.current?.flyTo([loc.lat, loc.lng], 14, {duration: 0.6});
  };

  const typeLabel = (t: HelpLocationSeed['type']) => {
    const map: Record<HelpLocationSeed['type'], {ru: string; kk: string}> = {
      CABINET_PRAVA: {ru: 'Кабинет права', kk: 'Құқық кабинеті'},
      TSON: {ru: 'ЦОН / eGov', kk: 'ХҚКО / eGov'},
      JUSTICE: {ru: 'Органы юстиции', kk: 'Әділет органы'},
      PROSECUTOR: {ru: 'Прокуратура', kk: 'Прокуратура'},
      BAR_ASSOCIATION: {ru: 'Коллегия адвокатов (БГЮП)', kk: 'Адвокаттар алқасы'},
    };
    return isKk ? map[t].kk : map[t].ru;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
          {isKk ? 'Тегін құқықтық көмек картасы' : 'Карта бесплатной юридической помощи'}
        </h1>
        <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
          {isKk
            ? 'Құқық кабинеттері, Адвокаттар алқалары (БГЮП), ХҚКО және Әділет департаменттері — қала және мекеме түрі бойынша сүзгі.'
            : 'Кабинеты права, коллегии адвокатов (гарантированная государством БГЮП), ЦОНы и органы юстиции на интерактивной карте Казахстана.'}
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3.5 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-semibold"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? (isKk ? 'Барлық қалалар' : 'Все города РК') : c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-semibold"
          >
            <option value="ALL">{isKk ? 'Барлық мекемелер' : 'Все типы организаций'}</option>
            <option value="BAR_ASSOCIATION">{typeLabel('BAR_ASSOCIATION')}</option>
            <option value="CABINET_PRAVA">{typeLabel('CABINET_PRAVA')}</option>
            <option value="TSON">{typeLabel('TSON')}</option>
            <option value="JUSTICE">{typeLabel('JUSTICE')}</option>
            <option value="PROSECUTOR">{typeLabel('PROSECUTOR')}</option>
          </select>
        </div>
      </section>

      {/* Interactive Leaflet Map */}
      <section className="rounded-2xl overflow-hidden border border-[#14213D]/12 dark:border-white/12 bg-white dark:bg-[#161F30] shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none">
        <div ref={mapContainerRef} className="w-full h-[380px] sm:h-[440px] z-10" />
      </section>

      {/* Accessible List Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((loc) => (
          <article
            key={loc.id}
            onClick={() => focusLocation(loc)}
            className={`p-5 rounded-2xl border cursor-pointer transition-all space-y-2 shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none ${
              selectedId === loc.id
                ? 'bg-white dark:bg-[#161F30] border-[#B8860B] ring-1 ring-[#B8860B]'
                : 'bg-white dark:bg-[#161F30] border-[#14213D]/10 dark:border-white/10 hover:border-[#B8860B]/60'
            }`}
          >
            <div className="text-[11px] font-bold uppercase text-[#B8860B]">
              {loc.city} · {typeLabel(loc.type)}
            </div>
            <h2 className="text-base font-bold tracking-[-0.01em] leading-snug">{isKk ? loc.nameKk : loc.nameRu}</h2>
            <p className="text-xs text-[#14213D]/75 dark:text-[#F3F4F6]/75 inline-flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1D4ED8]" strokeWidth={1.5} />
              <span>{isKk ? loc.addressKk : loc.addressRu}</span>
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#14213D]/10 dark:border-white/10 text-xs">
              <a href={`tel:${loc.phone}`} onClick={(e) => e.stopPropagation()} className="font-semibold text-[#1D4ED8] dark:text-[#93C5FD] inline-flex items-center gap-1 tabular-nums">
                <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{loc.phone}</span>
              </a>
              <span className="text-[#14213D]/65 dark:text-[#F3F4F6]/65 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{loc.hours}</span>
              </span>
            </div>
          </article>
        ))}
      </section>

      {/* Online portals section */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold">
            {isKk ? 'Онлайн өтініш беру порталдары' : 'Электронная подача обращений без визита'}
          </h3>
          <p className="text-xs text-[#14213D]/75 dark:text-[#F3F4F6]/75">
            {isKk ? 'Мемлекеттік органдарға ресми шағымдар мен сұраулар' : 'Официальные государственные сервисы обращений граждан РК'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <a href="https://eotinish.kz" target="_blank" rel="noreferrer" className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 inline-flex items-center gap-1.5">
            <span>eOtinish.kz</span>
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
          </a>
          <a href="https://egov.kz" target="_blank" rel="noreferrer" className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 inline-flex items-center gap-1.5">
            <span>eGov.kz (1414)</span>
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
          </a>
        </div>
      </section>
    </div>
  );
}
