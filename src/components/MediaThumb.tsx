import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface MediaThumbProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

export const MediaThumb: React.FC<MediaThumbProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br from-[#191B2D] via-[#121420] to-[#0D0E14] text-slate-400 ${className}`}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <Layers className="w-7 h-7 text-[#6366F1]/80" />
          <span className="text-xs font-medium text-slate-300 line-clamp-2">{alt}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#121420] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
};
