import { useState } from 'react';
import { Lightbox } from './Lightbox';

export function Gallery({ images, videos, name }: { images: string[]; videos: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const media = [...images, ...videos];
  const current = media[index] ?? media[0] ?? '';
  const isVideo = videos.includes(current);
  return (
    <div>
      {isVideo ? (
        <video src={current} controls className="aspect-square w-full rounded-lg bg-black" />
      ) : (
        <img src={current} alt={name} onClick={() => setZoom(true)} className="aspect-square w-full cursor-zoom-in rounded-lg object-cover" />
      )}
      {media.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {media.map((m, i) => (
            <button key={m} onClick={() => setIndex(i)} className="h-16 w-16 shrink-0 overflow-hidden rounded border">
              {videos.includes(m) ? '▶' : <img src={m} alt={`${name} ${i + 1}`} className="h-full w-full object-cover" />}
            </button>
          ))}
        </div>
      )}
      {zoom && <Lightbox src={current} onClose={() => setZoom(false)} />}
    </div>
  );
}
