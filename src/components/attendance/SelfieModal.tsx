import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MapPin, CheckCircle, AlertTriangle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SelfieModalProps {
  selfieUrl: string;
  employeeName: string;
  punchTime: string;
  address?: string;
  geoValid?: boolean;
  open: boolean;
  onClose: () => void;
}

export const SelfieModal: React.FC<SelfieModalProps> = ({
  selfieUrl, employeeName, punchTime, address, geoValid, open, onClose
}) => {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{employeeName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <img
            src={selfieUrl}
            alt={`${employeeName} attendance selfie`}
            className="w-full max-h-80 rounded-xl object-cover"
          />
          <p className="text-sm text-muted-foreground">{punchTime}</p>
          {address && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin size={14} />
              {address}
            </div>
          )}
          {geoValid !== undefined && (
            <div className={`flex items-center gap-1.5 text-xs ${geoValid ? 'text-emerald-600' : 'text-amber-600'}`}>
              {geoValid ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
              {geoValid ? 'Within office radius' : 'Outside office radius'}
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => window.open(selfieUrl, '_blank')}
          >
            <Download size={14} className="mr-1" /> Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
