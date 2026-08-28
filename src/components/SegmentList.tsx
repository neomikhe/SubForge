import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { findOverlaps } from '../core/segments';
import { useEditorStore, useSegments } from '../store/editor-store';
import { SegmentRow } from './SegmentRow';

type Props = {
  onSeek: (timeS: number) => void;
  onSplit: (id: string) => void;
};

const ESTIMATED_ROW_HEIGHT = 170;

export const SegmentList = ({ onSeek, onSplit }: Props): JSX.Element | null => {
  const segments = useSegments();
  const activeSegmentId = useEditorStore((state) => state.activeSegmentId);
  const editText = useEditorStore((state) => state.editText);
  const editTiming = useEditorStore((state) => state.editTiming);
  const merge = useEditorStore((state) => state.merge);
  const selectSegment = useEditorStore((state) => state.selectSegment);

  const viewportRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: segments.length,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 6,
  });

  const overlappingIds = useMemo(
    () => new Set(findOverlaps(segments).map((segment) => segment.id)),
    [segments],
  );
  const activeIndex = useMemo(
    () => segments.findIndex((segment) => segment.id === activeSegmentId),
    [segments, activeSegmentId],
  );

  const virtualizerRef = useRef(virtualizer);
  virtualizerRef.current = virtualizer;

  useEffect(() => {
    if (activeIndex < 0) return;
    if (viewportRef.current?.contains(document.activeElement)) return;
    virtualizerRef.current.scrollToIndex(activeIndex, { align: 'center' });
  }, [activeIndex]);

  if (segments.length === 0) return null;

  return (
    <div className="segments-viewport" ref={viewportRef}>
      <div
        className="segments-canvas"
        style={{ height: `${virtualizer.getTotalSize().toString()}px` }}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const segment = segments[item.index];
          if (!segment) return null;

          return (
            <div
              key={segment.id}
              className="segments-row"
              data-index={item.index}
              ref={virtualizer.measureElement}
              style={{ transform: `translateY(${item.start.toString()}px)` }}
            >
              <SegmentRow
                segment={segment}
                isActive={segment.id === activeSegmentId}
                isOverlapping={overlappingIds.has(segment.id)}
                onSeek={onSeek}
                onTextChange={editText}
                onTimingChange={editTiming}
                onSplit={onSplit}
                onMerge={merge}
                onSelect={selectSegment}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
