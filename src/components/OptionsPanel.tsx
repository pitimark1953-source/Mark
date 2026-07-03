import React, { useState, useEffect } from 'react';
import { KeyMappings, DEFAULT_KEYS } from '../types';
import { sfx } from '../utils/audio';
import { Volume2, VolumeX, RotateCcw, X } from 'lucide-react';

interface OptionsPanelProps {
  keys: KeyMappings;
  onUpdateKeys: (newKeys: KeyMappings) => void;
  onClose?: () => void;
  isEmbedded?: boolean;
}

export const OptionsPanel: React.FC<OptionsPanelProps> = ({
  keys,
  onUpdateKeys,
  onClose,
  isEmbedded = false,
}) => {
  const [listeningKey, setListeningKey] = useState<keyof KeyMappings | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(sfx.isSoundEnabled());

  useEffect(() => {
    if (!listeningKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      let keyName = e.key.toUpperCase();
      if (e.key === ' ') keyName = 'SPACE';
      if (e.key === 'ArrowUp') keyName = 'UP';
      if (e.key === 'ArrowDown') keyName = 'DOWN';
      if (e.key === 'ArrowLeft') keyName = 'LEFT';
      if (e.key === 'ArrowRight') keyName = 'RIGHT';

      onUpdateKeys({
        ...keys,
        [listeningKey]: keyName,
      });
      sfx.playSelect();
      setListeningKey(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [listeningKey, keys, onUpdateKeys]);

  const controlLabels: { id: keyof KeyMappings; label: string }[] = [
    { id: 'moveUp', label: 'เดินหน้า (MOVE UP)' },
    { id: 'moveDown', label: 'ถอยหลัง (MOVE DOWN)' },
    { id: 'moveLeft', label: 'เลี้ยวซ้าย (MOVE LEFT)' },
    { id: 'moveRight', label: 'เลี้ยวขวา (MOVE RIGHT)' },
    { id: 'attack', label: 'ต่อย/โจมตี (ATTACK)' },
    { id: 'special', label: 'เต้นสกิลพิเศษ (DANCE SKILL)' },
    { id: 'jump', label: 'กระโดด (JUMP)' },
  ];

  const handleKeyClick = (id: keyof KeyMappings) => {
    sfx.playSelect();
    setListeningKey(listeningKey === id ? null : id);
  };

  const handleReset = () => {
    sfx.playSelect();
    onUpdateKeys(DEFAULT_KEYS);
    setListeningKey(null);
  };

  const handleToggleSound = () => {
    const newState = sfx.toggleSound();
    setSoundEnabled(newState);
    if (newState) sfx.playSelect();
  };

  const containerClasses = isEmbedded
    ? "relative w-full max-w-[340px] bg-[#141414]/90 border-l-4 border-[#e11d48] p-6 md:p-8 shadow-[20px_0_50px_rgba(0,0,0,0.5)] z-20 backdrop-blur-sm transition-all animate-fadeIn"
    : "fixed right-4 md:right-10 top-1/2 -translate-y-1/2 w-[320px] md:w-[360px] bg-[#141414]/95 border-l-4 border-[#e11d48] p-6 md:p-8 shadow-[20px_0_50px_rgba(0,0,0,0.8)] z-50 backdrop-blur-md rounded-r-lg";

  return (
    <div className={containerClasses}>
      <div className="flex justify-between items-center mb-6 border-b border-[#333] pb-3">
        <h2 className="text-lg md:text-xl font-bold text-[#e11d48] uppercase tracking-wider flex items-center gap-2">
          <span>ตัวเลือกการบังคับ</span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleSound}
            className="p-1.5 hover:text-[#e11d48] text-gray-400 transition-colors"
            title={soundEnabled ? "ปิดเสียง" : "เปิดเสียง"}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 hover:text-[#e11d48] text-gray-400 transition-colors"
            title="คืนค่าเริ่มต้น"
          >
            <RotateCcw size={18} />
          </button>
          {onClose && (
            <button
              onClick={() => { sfx.playSelect(); onClose(); }}
              className="p-1.5 hover:text-[#e11d48] text-gray-400 transition-colors ml-1"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {listeningKey && (
        <div className="mb-4 py-2 px-3 bg-[#e11d48]/20 border border-[#e11d48] rounded text-center text-xs text-[#e11d48] font-bold animate-pulse">
          กดปุ่มบนคีย์บอร์ดที่ต้องการตั้งค่าสำหรับ "{controlLabels.find(c => c.id === listeningKey)?.label.split(' ')[0]}"...
        </div>
      )}

      <div className="space-y-3.5">
        {controlLabels.map(({ id, label }) => {
          const isListening = listeningKey === id;
          return (
            <div key={id} className="flex justify-between items-center">
              <span className="text-xs md:text-sm text-[#888] uppercase font-semibold">
                {label}
              </span>
              <button
                onClick={() => handleKeyClick(id)}
                className={`px-3 py-1.5 rounded font-mono text-xs md:text-sm border min-w-[56px] text-center transition-all ${
                  isListening
                    ? "bg-[#e11d48] text-white border-[#ff4d6d] shadow-[0_0_10px_rgba(225,29,72,0.8)] scale-105"
                    : "bg-[#333] hover:bg-[#444] text-white border-[#444]"
                }`}
              >
                {isListening ? "???" : keys[id]}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-3 border-t border-[#222] text-[11px] text-[#666] leading-relaxed">
        * คลิกที่ปุ่มเพื่อเปลี่ยนการตั้งค่าปุ่มกดตามความถนัดของท่าน
      </div>
    </div>
  );
};
