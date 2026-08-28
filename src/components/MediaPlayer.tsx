import { useEffect, useRef, type JSX, type RefObject } from 'react';
import { findSegmentAt } from '../core/segment-operations';
import { useEditorStore, useSegments } from '../store/editor-store';

type Props = {
  mediaUrl: string;
  videoRef: RefObject<HTMLVideoElement | null>;
};

export const MediaPlayer = ({ mediaUrl, videoRef }: Props): JSX.Element => {
  const segments = useSegments();
  const setActiveSegment = useEditorStore((state) => state.setActiveSegment);
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let lastId: string | null = null;
    const syncActiveSegment = (): void => {
      const active = findSegmentAt(segmentsRef.current, video.currentTime);
      if (active?.id === lastId) return;
      lastId = active?.id ?? null;
      setActiveSegment(lastId);
    };

    video.addEventListener('timeupdate', syncActiveSegment);
    video.addEventListener('seeked', syncActiveSegment);

    return () => {
      video.removeEventListener('timeupdate', syncActiveSegment);
      video.removeEventListener('seeked', syncActiveSegment);
    };
  }, [videoRef, setActiveSegment]);

  return (
    <section className="player">
      <video ref={videoRef} src={mediaUrl} controls preload="metadata" />
    </section>
  );
};
