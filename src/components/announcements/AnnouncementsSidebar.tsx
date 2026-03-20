import React, { useEffect, useState } from 'react';
import { CalendarDays, BarChart3, Cake } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import { format, startOfMonth, addDays } from 'date-fns';

interface Props {
  isHR: boolean;
}

const AnnouncementsSidebar: React.FC<Props> = ({ isHR }) => {
  const { org } = useOrg();
  const [stats, setStats] = useState({ total: 0, thisMonth: 0, pinned: 0 });
  const [events, setEvents] = useState<{ id: string; title: string; published_at: string }[]>([]);
  const [birthdays, setBirthdays] = useState<{ id: string; first_name: string; last_name: string; date_of_birth: string }[]>([]);

  useEffect(() => {
    if (!org?.id) return;

    if (isHR) {
      supabase.from('announcements').select('*', { count: 'exact', head: true }).eq('org_id', org.id)
        .then(({ count }) => setStats(s => ({ ...s, total: count || 0 })));
      supabase.from('announcements').select('*', { count: 'exact', head: true }).eq('org_id', org.id)
        .gte('published_at', format(startOfMonth(new Date()), 'yyyy-MM-dd'))
        .then(({ count }) => setStats(s => ({ ...s, thisMonth: count || 0 })));
      supabase.from('announcements').select('*', { count: 'exact', head: true }).eq('org_id', org.id)
        .eq('is_pinned', true)
        .then(({ count }) => setStats(s => ({ ...s, pinned: count || 0 })));
    }

    // Events
    supabase.from('announcements').select('id, title, published_at')
      .eq('org_id', org.id).eq('type', 'event')
      .gte('published_at', new Date().toISOString())
      .order('published_at', { ascending: true }).limit(5)
      .then(({ data }) => { if (data) setEvents(data); });

    // Birthdays
    supabase.from('employees').select('id, first_name, last_name, date_of_birth')
      .eq('org_id', org.id).eq('employment_status', 'active')
      .not('date_of_birth', 'is', null)
      .then(({ data }) => {
        if (!data) return;
        const today = new Date();
        const weekEnd = addDays(today, 7);
        const upcoming = data.filter(emp => {
          if (!emp.date_of_birth) return false;
          const dob = new Date(emp.date_of_birth);
          const thisYearBday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
          return thisYearBday >= today && thisYearBday <= weekEnd;
        });
        setBirthdays(upcoming);
      });
  }, [org?.id, isHR]);

  return (
    <div className="space-y-4">
      {isHR && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Total Posted</span><span className="font-medium">{stats.total}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">This Month</span><span className="font-medium">{stats.thisMonth}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Pinned</span><span className="font-medium">{stats.pinned}</span></div>
          </CardContent>
        </Card>
      )}

      {events.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" /> Upcoming Events
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {events.map(ev => (
              <div key={ev.id} className="flex items-center gap-2 text-sm">
                <CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="truncate">{ev.title}</span>
                <span className="ml-auto text-xs text-muted-foreground whitespace-nowrap">
                  {format(new Date(ev.published_at), 'MMM d')}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {birthdays.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Cake className="h-4 w-4 text-pink-500" /> Birthdays This Week
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {birthdays.map(emp => {
              const dob = new Date(emp.date_of_birth);
              const bday = new Date(new Date().getFullYear(), dob.getMonth(), dob.getDate());
              return (
                <div key={emp.id} className="flex items-center gap-2 text-sm">
                  <span>🎂</span>
                  <span>{emp.first_name} {emp.last_name}'s birthday</span>
                  <span className="ml-auto text-xs text-muted-foreground">{format(bday, 'MMM d')}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AnnouncementsSidebar;
