import React from 'react';
import { MapPin, CalendarCheck, Package } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

const features = [
  { icon: MapPin, text: 'Attendance with GPS geotagging' },
  { icon: CalendarCheck, text: 'Leave, Payroll, Assets in one place' },
  { icon: Package, text: 'Built for Indian SMEs' },
];

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-primary-foreground">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 font-display font-bold text-lg">
              W
            </div>
            <span className="font-display text-2xl font-bold tracking-tight">WorkNest</span>
          </div>
          <p className="mt-1 text-sm text-primary-foreground/70">
            HR made simple. ₹1 per employee per day.
          </p>
        </div>

        <div className="space-y-6">
          {features.map((f, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <f.icon className="h-5 w-5" />
              </div>
              <span className="text-base font-medium">{f.text}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-primary-foreground/50">
          © {new Date().getFullYear()} WorkNest. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex w-full items-center justify-center bg-background px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
};

export default AuthLayout;
