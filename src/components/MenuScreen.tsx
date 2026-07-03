import React, { useState } from 'react';
import { MenuAction, KeyMappings } from '../types';
import { OptionsPanel } from './OptionsPanel';
import { sfx } from '../utils/audio';

interface MenuScreenProps {
  onSelectAction: (action: MenuAction) => void;
  keys: KeyMappings;
  onUpdateKeys: (newKeys: KeyMappings) => void;
}

export const MenuScreen: React.FC<MenuScreenProps> = ({
  onSelectAction,
  keys,
  onUpdateKeys,
}) => {
  const [activeMenu, setActiveMenu] = useState<MenuAction>('start');
  const [showOptions, setShowOptions] = useState<boolean>(false);

  const menuItems: { id: MenuAction; label: string }[] = [
    { id: 'start', label: 'เริ่มเกม / START' },
    { id: 'options', label: 'ตั้งค่า / OPTIONS' },
    { id: 'exit', label: 'ออก / EXIT' },
  ];

  const handleHover = (id: MenuAction) => {
    setActiveMenu(id);
  };

  const handleClick = (id: MenuAction) => {
    sfx.playSelect();
    setActiveMenu(id);
    if (id === 'options') {
      setShowOptions(!showOptions);
    } else {
      onSelectAction(id);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#000000] flex items-center justify-center overflow-hidden relative select-none font-sans">
      {/* Giant Background Watermark Text strictly from Artistic Flair HTML */}
      <div className="absolute text-[110px] sm:text-[160px] md:text-[200px] font-black text-[#111] z-0 pointer-events-none leading-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap tracking-[-6px] md:tracking-[-10px]">
        DAN SAI
      </div>

      <div className="w-full max-w-[1024px] min-h-[768px] relative flex flex-col items-center justify-between text-white py-12 px-4 md:py-[60px] z-10">
        <div className="flex-1 flex flex-col items-center justify-center my-auto w-full relative">
          
          {/* Logo container with Cloudinary URL */}
          <div className="mb-5 relative group">
            <div className="absolute -inset-4 bg-[#e11d48]/10 rounded-full blur-2xl group-hover:bg-[#e11d48]/20 transition-all duration-700"></div>
            <img
              src="https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/logo_fj2ctz.png"
              alt="Dan Sai Logo"
              className="h-[160px] sm:h-[190px] md:h-[220px] w-auto drop-shadow-[0_0_20px_rgba(255,0,0,0.4)] animate-glow relative z-10 transition-transform duration-500 hover:scale-105"
            />
          </div>

          {/* Game Title strictly Kanit Google Font */}
          <h1 className="text-4xl sm:text-6xl md:text-[72px] font-black uppercase tracking-[-1px] md:tracking-[-2px] m-0 leading-none bg-gradient-to-b from-[#ffffff] to-[#999999] bg-clip-text text-transparent text-center drop-shadow-sm">
            Dan Sai Adventure
          </h1>

          {/* Subtitle strictly matching theme */}
          <div className="text-sm sm:text-base md:text-[18px] tracking-[6px] md:tracking-[10px] text-[#e11d48] font-semibold mt-3 uppercase text-center">
            ผีตาโขนในตำนาน
          </div>

          {/* Menu & Options Container */}
          <div className="flex flex-col md:flex-row items-center justify-center w-full mt-8 md:mt-12 relative">
            <nav className="flex flex-col gap-3 md:gap-[15px] items-center z-10">
              {menuItems.map((item) => {
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onMouseEnter={() => handleHover(item.id)}
                    onClick={() => handleClick(item.id)}
                    className={`bg-transparent border-none text-lg sm:text-2xl md:text-[28px] font-semibold cursor-pointer py-2 px-8 md:px-[40px] transition-all duration-300 tracking-[2px] uppercase relative ${
                      isActive || (item.id === 'options' && showOptions)
                        ? "text-[#e11d48] scale-105 md:scale-110 drop-shadow-[0_0_12px_rgba(225,29,72,0.6)]"
                        : "text-white hover:text-[#e11d48] hover:scale-105 opacity-80 hover:opacity-100"
                    }`}
                  >
                    {(isActive || (item.id === 'options' && showOptions)) && (
                      <span className="absolute left-1 md:left-2 text-sm sm:text-lg md:text-[20px] top-1/2 -translate-y-1/2 animate-pulse text-[#e11d48]">
                        ▶
                      </span>
                    )}
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Options Panel overlay/side strictly matching Artistic Flair */}
            {showOptions && (
              <div className="mt-8 md:mt-0 md:absolute md:right-4 lg:right-10 top-1/2 md:-translate-y-1/2 z-30 animate-fadeIn">
                <OptionsPanel
                  keys={keys}
                  onUpdateKeys={onUpdateKeys}
                  onClose={() => setShowOptions(false)}
                  isEmbedded={true}
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer strictly from Artistic Flair HTML */}
        <div className="w-full px-2 sm:px-8 md:px-[60px] flex flex-col sm:flex-row justify-between items-center sm:items-end gap-2 z-10 text-[#444] text-[10px] md:text-xs uppercase tracking-[1px] mt-6">
          <div>VERSION 1.2.0-BETA</div>
          <div className="text-center sm:text-right">© 2024 DAN SAI STUDIO - ALL RIGHTS RESERVED</div>
        </div>
      </div>
    </div>
  );
};
