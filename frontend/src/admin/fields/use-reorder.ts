import { useState } from 'react';

/**
 * Native drag-and-drop reordering — no library, and it is what replaces the
 * "ordem" number field the admin used to have to type.
 */
export function useReorder<T>(items: T[], onReorder: (next: T[]) => void) {
  const [dragging, setDragging] = useState<number | null>(null);

  function move(from: number, to: number) {
    if (from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorder(next);
  }

  return {
    dragging,
    handlers: (index: number) => ({
      draggable: true,
      onDragStart: () => setDragging(index),
      onDragEnd: () => setDragging(null),
      onDragOver: (event: React.DragEvent) => {
        event.preventDefault();
        if (dragging !== null && dragging !== index) {
          move(dragging, index);
          setDragging(index);
        }
      },
    }),
    /** Keyboard equivalent, so reordering is not mouse-only. */
    moveBy: (index: number, delta: number) => {
      const target = index + delta;
      if (target >= 0 && target < items.length) move(index, target);
    },
  };
}
