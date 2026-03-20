import React from 'react';
import { MapPin, CheckCircle, AlertTriangle } from 'lucide-react';
import { formatDistance, type GeoValidationResult } from '@/lib/olaMaps';

interface GeoPillProps {
  geoResult: GeoValidationResult | null;
  small?: boolean;
}

export const GeoPill: React.FC<GeoPillProps> = ({ geoResult, small }) => {
  if (!geoResult) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
        <MapPin size={12} /> Locating...
      </span>
    );
  }

  if (geoResult.valid) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
        <CheckCircle size={small ? 10 : 12} />
        {small ? geoResult.locationName : `${geoResult.locationName} • ${geoResult.distanceMeters}m`}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
      <AlertTriangle size={small ? 10 : 12} />
      {formatDistance(geoResult.distanceMeters)} away
    </span>
  );
};
