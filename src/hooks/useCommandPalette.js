import { useState, useEffect } from 'react';
import { shouldOpenShortcutHelp, shouldToggleCommandPalette } from './commandPaletteShortcuts';

export const useCommandPalette = () => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (shouldToggleCommandPalette(event)) {
        event.preventDefault();
        setIsPaletteOpen((previous) => !previous);
        setIsShortcutsOpen(false);
        return;
      }

      if (shouldOpenShortcutHelp(event)) {
        event.preventDefault();
        setIsShortcutsOpen((previous) => !previous);
        setIsPaletteOpen(false);
        return;
      }

      if (event.key === 'Escape') {
        if (isPaletteOpen || isShortcutsOpen) {
          event.preventDefault();
          setIsPaletteOpen(false);
          setIsShortcutsOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaletteOpen, isShortcutsOpen]);

  return {
    isPaletteOpen,
    setIsPaletteOpen,
    isShortcutsOpen,
    setIsShortcutsOpen
  };
};
