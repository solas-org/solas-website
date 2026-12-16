import React, { useState, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2 } from 'lucide-react';
import { EdlComponent, EntityType } from '../types';
import { EDL_COMPONENTS_POOL } from '../data';
import GameCard from './GameCard';
import { EdlEntityStage, ShapeBadge, EmptyStateShape, BitmaskShapes } from './EdlShapes';

// Цвета типов сущности — те же M3-роли, что у кнопок выбора типа сверху:
// Config -> tertiary, System -> primary, Composition -> secondary.
// (Классы записаны целиком, чтобы Tailwind их увидел.)
const ENTITY_STYLE: Record<EntityType | 'Empty', { text: string; chip: string; accent: 'primary' | 'secondary' | 'tertiary' }> = {
  Empty: { text: 'text-[#cac4d0]', chip: 'text-[#cac4d0] bg-white/5 border-white/10', accent: 'secondary' },
  Config: { text: 'text-m3-tertiary', chip: 'text-m3-tertiary bg-m3-tertiaryContainer/30 border-m3-tertiary/20', accent: 'tertiary' },
  System: { text: 'text-m3-primary', chip: 'text-m3-primary bg-m3-primaryContainer/30 border-m3-primary/20', accent: 'primary' },
  Composition: { text: 'text-m3-secondary', chip: 'text-m3-secondary bg-m3-secondaryContainer/30 border-m3-secondary/20', accent: 'secondary' },
};

// Memoized component for individual component items to prevent re-renders
const ComponentItem = memo(function ComponentItem({
  comp,
  isAdded,
  onAdd,
  onRemove,
  accentColor
}: {
  comp: EdlComponent;
  isAdded: boolean;
  onAdd: () => void;
  onRemove: () => void;
  accentColor: 'tertiary' | 'primary';
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      key={comp.id}
      id={`add-comp-${comp.id}`}
      className="cursor-pointer relative"
      style={{ display: 'inline-block' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        onClick={onAdd}
        disabled={isAdded}
        className={`text-left p-3 rounded-2xl text-xs flex flex-col justify-between transition-all w-full ${!isAdded ? 'group' : ''} ${
          isAdded
            ? 'text-[#cac4d0]/40 cursor-not-allowed opacity-50 pointer-events-none'
            : accentColor === 'tertiary'
              ? 'bg-m3-tertiaryContainer/10 hover:bg-m3-tertiaryContainer/20 border-m3-tertiary/25 hover:border-m3-tertiary/60 text-m3-onTertiaryContainer cursor-pointer'
              : 'bg-m3-primaryContainer/10 hover:bg-m3-primaryContainer/20 border-m3-primary/25 hover:border-m3-primary/60 text-m3-onPrimaryContainer cursor-pointer'
        }`}
      >
        <div className="flex items-center justify-between w-full mb-1 gap-2">
          <ShapeBadge kind={comp.type === 'data' ? 'data' : 'logic'} hovered={hovered && !isAdded} sizeRem={1.5} dim={isAdded} />
          <span className="font-mono font-bold text-white text-xs mr-auto">{comp.name}</span>
          <Plus className={`w-4 h-4 shrink-0 transition-opacity ${accentColor === 'tertiary' ? 'text-m3-tertiary' : 'text-m3-primary'} ${!isAdded ? 'group-hover:opacity-100 opacity-0' : 'opacity-0'}`} />
        </div>
        <span className="text-[10px] text-[#cac4d0] opacity-80 leading-snug line-clamp-2">{comp.description}</span>
      </button>
      {!isAdded && (
        <div className="absolute inset-0 -m-3 pointer-events-none">
          <div className="w-full h-full rounded-2xl hover:scale-[1.04] active:scale-[0.98] transition-transform duration-150 ease-out pointer-events-none" />
        </div>
      )}
    </div>
  );
});

// Memoized component for selected component display
const SelectedComponentItem = memo(function SelectedComponentItem({
  comp,
  onRemove
}: {
  comp: EdlComponent;
  onRemove: () => void;
}) {
  return (
    <motion.div
      key={comp.id}
      initial={{ opacity: 0, height: 0, scale: 0.92, y: 10 }}
      animate={{ opacity: 1, height: 'auto', scale: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, scale: 0.85, y: -8, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 26,
        mass: 0.4,
      }}
      style={{ willChange: 'transform, opacity, height', overflow: 'hidden' }}
      className="mb-2"
    >
      <div
        className={`p-3 mx-1 border-2 border-dashed rounded-xl flex items-center justify-between text-xs font-mono font-medium ${
          comp.type === 'data'
            ? 'bg-m3-tertiaryContainer/25 border-m3-tertiary/35 text-m3-onTertiaryContainer'
            : 'bg-m3-primaryContainer/25 border-m3-primary/35 text-m3-onPrimaryContainer'
        }`}
      >
        <ShapeBadge kind={comp.type === 'data' ? 'data' : 'logic'} sizeRem={2} />
        <div className="flex flex-col gap-0.5 truncate px-2.5 mr-auto min-w-0">
          <div className="flex items-center gap-2 truncate">
            <span className="truncate font-bold text-white">{comp.name}</span>
          </div>
          <span className="text-[10px] text-[#cac4d0]/70 truncate">{comp.description}</span>
        </div>
        <button
          id={`remove-comp-${comp.id}`}
          onClick={onRemove}
          className="text-[#cac4d0] hover:text-red-400 p-1.5 rounded-lg hover:bg-white/10 transition-all outline-none shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
});

function EdlSandboxComponent() {
  const [selectedComponents, setSelectedComponents] = useState<EdlComponent[]>([
    EDL_COMPONENTS_POOL[0], // TransformData
    EDL_COMPONENTS_POOL[2], // HealthData
  ]);

  // Determine entity type based on composition - memoized
  const entityType = useMemo((): EntityType | 'Empty' => {
    if (selectedComponents.length === 0) return 'Empty';
    const hasData = selectedComponents.some(c => c.type === 'data');
    const hasLogic = selectedComponents.some(c => c.type === 'logic');

    if (hasData && hasLogic) return 'Composition';
    if (hasData) return 'Config';
    return 'System';
  }, [selectedComponents]);

  // Generate binary bitmask based on selected item indices - memoized
  const bitmask = useMemo(() => {
    return EDL_COMPONENTS_POOL.map(poolComponent => {
      const isSelected = selectedComponents.some(sc => sc.id === poolComponent.id);
      return isSelected ? '1' : '0';
    }).join('');
  }, [selectedComponents]);

  const selectedIds = useMemo(() => new Set(selectedComponents.map(c => c.id)), [selectedComponents]);

  // Handle adding components - useCallback for stability
  const addComponent = useCallback((comp: EdlComponent) => {
    setSelectedComponents(prev => {
      if (prev.some(sc => sc.id === comp.id)) return prev;
      return [...prev, comp];
    });
  }, []);

  // Handle removing components - useCallback for stability
  const removeComponent = useCallback((id: string) => {
    setSelectedComponents(prev => prev.filter(c => c.id !== id));
  }, []);

  // Preset loading helpers - useCallback for stability
  const loadPreset = useCallback((type: EntityType | 'Empty') => {
    if (type === 'Empty') {
      setSelectedComponents([]);
      return;
    }
    if (type === 'Config') {
      setSelectedComponents(EDL_COMPONENTS_POOL.filter(c => c.type === 'data').slice(0, 3));
    } else if (type === 'System') {
      setSelectedComponents(EDL_COMPONENTS_POOL.filter(c => c.type === 'logic').slice(0, 3));
    } else {
      setSelectedComponents([
        EDL_COMPONENTS_POOL[0], // TransformData
        EDL_COMPONENTS_POOL[1], // PhysicsData
        EDL_COMPONENTS_POOL[7], // MovementSystem
        EDL_COMPONENTS_POOL[11], // RenderSystem
      ]);
    }
  }, []);

  // Check active presets for visual highlighting - memoized
  const isPresetEmptyActive = useMemo(() => selectedComponents.length === 0, [selectedComponents]);
  const isPresetConfigActive = useMemo(() =>
    selectedComponents.length > 0 && selectedComponents.every(c => c.type === 'data'),
    [selectedComponents]
  );
  const isPresetSystemActive = useMemo(() =>
    selectedComponents.length > 0 && selectedComponents.every(c => c.type === 'logic'),
    [selectedComponents]
  );
  const isPresetCompositionActive = useMemo(() =>
    selectedComponents.length > 0 &&
    selectedComponents.some(c => c.type === 'data') &&
    selectedComponents.some(c => c.type === 'logic'),
    [selectedComponents]
  );

  // Memoize data and logic component arrays to avoid re-filtering on every render
  const dataComponents = useMemo(() => EDL_COMPONENTS_POOL.filter(c => c.type === 'data'), []);
  const logicComponents = useMemo(() => EDL_COMPONENTS_POOL.filter(c => c.type === 'logic'), []);

  // Memoize preset buttons
  const presetButtons = useMemo(() => [
    {
      id: 'preset-empty',
      label: 'Очистить Сущность',
      isActive: isPresetEmptyActive,
      className: isPresetEmptyActive
        ? 'bg-white/20 text-white font-bold'
        : 'bg-white/5 text-[#ede8f5] hover:bg-white/10',
      onClick: () => loadPreset('Empty'),
    },
    {
      id: 'preset-config',
      label: 'Config (Только Data)',
      isActive: isPresetConfigActive,
      className: isPresetConfigActive
        ? 'bg-m3-tertiary text-m3-onTertiary font-bold'
        : 'bg-m3-tertiaryContainer/40 text-m3-onTertiaryContainer hover:bg-m3-tertiaryContainer/60',
      onClick: () => loadPreset('Config'),
    },
    {
      id: 'preset-system',
      label: 'System (Только Logic)',
      isActive: isPresetSystemActive,
      className: isPresetSystemActive
        ? 'bg-m3-primary text-m3-onPrimary font-bold'
        : 'bg-m3-primaryContainer/40 text-m3-onPrimaryContainer hover:bg-m3-primaryContainer/60',
      onClick: () => loadPreset('System'),
    },
    {
      id: 'preset-composition',
      label: 'Composition (Data + Logic)',
      isActive: isPresetCompositionActive,
      className: isPresetCompositionActive
        ? 'bg-m3-secondary text-[color:var(--color-m3-onSecondary,#332D41)] font-bold'
        : 'bg-m3-secondaryContainer/40 text-[color:var(--color-m3-onSecondaryContainer,#E8DEF8)] hover:bg-m3-secondaryContainer/60',
      onClick: () => loadPreset('Composition'),
    },
  ], [isPresetEmptyActive, isPresetConfigActive, isPresetSystemActive, isPresetCompositionActive, loadPreset]);

  return (
    <section className="py-16 md:py-24 relative bg-transparent">
      <div className="max-w-6xl mx-auto px-4">

        {/* Header Title with MD3 Feel */}
        <div className="text-center mb-12">
          <h2 className="font-display text-2xl md:text-4xl text-white mt-4 tracking-tight">
            Entity | Data | Logic
          </h2>
          <p className="mt-4 text-m text-[#cac4d0] max-w-xxl mx-auto">
            В Solas сущности могут хранить только 1 экземпляр компонента. Поиск осуществляется при помощи битовых масок, где каждый бит отвечает за наличие компонента у сущности. В будущем редакторе тип сущности будет определяться автоматически, чтобы упростить навигацию и поиск сущностей по типу. Попробуйте кликать по компонентам!
          </p>
        </div>

        {/* Preset selections - memoized */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {presetButtons.map(btn => (
            <button
              key={btn.id}
              id={btn.id}
              onClick={btn.onClick}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all outline-none focus:outline-none focus:ring-0 ${btn.className}`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Sandbox Content Block - Expressive Material 3 Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

          {/* TOP LEFT HERO: Visualizer Entity Orb Stage - col-span-7 */}
          <GameCard id="edl-visualizer-card" accent={ENTITY_STYLE[entityType].accent} className="lg:col-span-7 min-h-[460px] flex flex-col justify-between items-center text-center relative overflow-hidden p-8">

            {/* Material Shapes stage: морфящиеся фигуры m3e-shape + спутники под каждый тип сущности */}
            <EdlEntityStage entityType={entityType} componentCount={selectedComponents.length} />

            {/* Description matching core state */}
            <div className="z-10 w-full flex flex-col items-center justify-center text-center mt-auto pt-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={entityType}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <h4 className={`font-display font-bold text-xl ${ENTITY_STYLE[entityType].text}`}>
                    {entityType === 'Empty' && 'Пустой контейнер Entity'}
                    {entityType === 'Config' && 'Тип определен: CONFIG'}
                    {entityType === 'System' && 'Тип определен: SYSTEM'}
                    {entityType === 'Composition' && 'Тип определен: COMPOSITION'}
                  </h4>
                  <p className="text-xs text-[#cac4d0] mt-1.5 leading-relaxed max-w-md mx-auto">
                    {entityType === 'Empty' && 'Сущности Solas полностью пусты изначально. Добавьте данные или классы логики из интерактивной библиотеки ниже.'}
                    {entityType === 'Config' && 'Сущность содержит только данные (Config). Отлично подходит для хранения игровой информации, сохранений и балансов.'}
                    {entityType === 'System' && 'Сущность содержит только логику без данных. Выполняет роль чистой игровой системы.'}
                    {entityType === 'Composition' && 'Сущность содержит как данные, так и логику. Полноценная игровая Композиция.'}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

          </GameCard>

          {/* TOP RIGHT: Current Entity Attached Components - col-span-5 */}
          <GameCard id="edl-composition-card" accent={entityType === 'Empty' ? 'tertiary' : ENTITY_STYLE[entityType].accent} className="lg:col-span-5 min-h-[460px] flex flex-col justify-between p-6">
            <div className="relative">
              <div className="flex justify-center items-center mb-6">
                <span className="font-display text-lg text-white">
                  Состав сущности
                </span>
              </div>

              {/* Added Components list */}
              <div className="h-[360px] overflow-y-auto pl-1 px-1.5 py-1.5 scrollbox bg-black/20 rounded-2xl relative">
                <AnimatePresence initial={false} mode="sync">
                  {selectedComponents.map(comp => (
                    <SelectedComponentItem
                      key={comp.id}
                      comp={comp}
                      onRemove={() => removeComponent(comp.id)}
                    />
                  ))}
                </AnimatePresence>

                {/* Empty state - separate fixed overlay */}
                <AnimatePresence mode="wait">
                  {selectedComponents.length === 0 && (
                    <motion.div
                      key="empty-overlay"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                      className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 pointer-events-none z-10"
                    >
                      <div className="w-16 h-16 flex items-center justify-center">
                        <EmptyStateShape />
                      </div>
                      <span className="text-xs text-[#cac4d0]/60 font-medium">Сущность пока пуста</span>
                      <span className="text-[10px] text-white/30">Выберите компоненты из библиотеки ниже</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Technical Diagnostics Footer */}
            <div className="mt-4 pt-4 flex flex-col items-center justify-center font-mono text-[11px] text-[#cac4d0]">
              <BitmaskShapes items={EDL_COMPONENTS_POOL} selectedIds={selectedIds} />
              <span className={`text-[12px] font-bold border-2 px-3 py-1 rounded-lg transition-colors duration-500 ${ENTITY_STYLE[entityType].chip}`}>
                BITMASK INDEX: {bitmask.slice(0, 4)} {bitmask.slice(4, 8)} {bitmask.slice(8, 12)}
              </span>
            </div>

          </GameCard>

          {/* BOTTOM ROW: Expressive Component Library Drawer - col-span-12 */}
          <GameCard id="edl-library-card" accent="primary" className="lg:col-span-12 p-8 overflow-hidden">
            <div className="flex justify-center items-center mb-6">
              <span className="font-display text-lg text-white">
                Интерактивная библиотека компонентов
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Data Column */}
              <div className="space-y-3">
                <span className="text-xs font-mono tracking-wider uppercase text-m3-onTertiaryContainer font-bold block mb-2 text-center bg-m3-tertiaryContainer/40 rounded-full py-1">
                  Любые данные
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dataComponents.map(comp => (
                    <ComponentItem
                      key={comp.id}
                      comp={comp}
                      isAdded={selectedIds.has(comp.id)}
                      onAdd={() => addComponent(comp)}
                      onRemove={() => {}}
                      accentColor="tertiary"
                    />
                  ))}
                </div>
              </div>

              {/* Logic Column */}
              <div className="space-y-3">
                <span className="text-xs font-mono tracking-wider uppercase text-m3-onPrimaryContainer font-bold block mb-2 text-center bg-m3-primaryContainer/40 rounded-full py-1">
                  Игровая логика
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {logicComponents.map(comp => (
                    <ComponentItem
                      key={comp.id}
                      comp={comp}
                      isAdded={selectedIds.has(comp.id)}
                      onAdd={() => addComponent(comp)}
                      onRemove={() => {}}
                      accentColor="primary"
                    />
                  ))}
                </div>
              </div>

            </div>
          </GameCard>

        </div>

      </div>
    </section>
  );
}

export default memo(EdlSandboxComponent);
