import React from 'react';
import { CameraOff } from 'lucide-react';

interface SelfiePreviewProps {
  url: string | null | undefined;
  size?: number;
  onClick?: () => void;
}

export const SelfiePreview: React.FC<SelfiePreviewProps> = ({ url, size = 40, onClick }) => {
  if (!url) {
    return (
      <div
        className="rounded-full bg-muted flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <CameraOff size={size / 2.5} className="text-muted-foreground" />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt="Attendance selfie"
      onClick={onClick}
      className="rounded-full object-cover cursor-pointer border-2 border-background shadow-sm hover:scale-110 transition-transform"
      style={{ width: size, height: size }}
    />
  );
};
