import React from 'react';
import { Upload } from 'lucide-react';

interface FileUploadProps {
  accept?: string;
  onFileSelect: (file: File) => void;
  label?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  accept = 'image/*',
  onFileSelect,
  label = 'Upload file',
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card px-6 py-8 text-center transition-colors hover:border-primary hover:bg-primary-light">
      <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="mt-1 text-xs text-muted-foreground">Click to browse</span>
      <input type="file" accept={accept} className="hidden" onChange={handleChange} />
    </label>
  );
};

export default FileUpload;
