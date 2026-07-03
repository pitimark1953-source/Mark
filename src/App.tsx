/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ScreenState, KeyMappings, DEFAULT_KEYS, MenuAction } from './types';
import { MenuScreen } from './components/MenuScreen';
import { GameCanvas3D } from './components/GameCanvas3D';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('menu');
  const [keys, setKeys] = useState<KeyMappings>(() => {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('dansai_keys');
      if (saved) {
        try {
          return { ...DEFAULT_KEYS, ...JSON.parse(saved) };
        } catch (e) {
          console.error("Failed to parse saved keys", e);
        }
      }
    }
    return DEFAULT_KEYS;
  });

  const handleUpdateKeys = (newKeys: KeyMappings) => {
    setKeys(newKeys);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('dansai_keys', JSON.stringify(newKeys));
    }
  };

  const handleMenuAction = (action: MenuAction) => {
    if (action === 'start') {
      setScreen('game');
    } else if (action === 'exit') {
      if (typeof window !== 'undefined') {
        // Try closing or reset to menu
        setScreen('menu');
      }
    }
  };

  return (
    <main className="w-full min-h-screen bg-black text-white selection:bg-[#e11d48] selection:text-white">
      {screen === 'menu' && (
        <MenuScreen
          onSelectAction={handleMenuAction}
          keys={keys}
          onUpdateKeys={handleUpdateKeys}
        />
      )}
      {screen === 'game' && (
        <GameCanvas3D
          keys={keys}
          onExitToMenu={() => setScreen('menu')}
        />
      )}
    </main>
  );
}

