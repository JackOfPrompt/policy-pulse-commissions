import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import type { Announcement } from '@/types';

export function useAnnouncements() {
  const { org } = useOrg();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchAnnouncements = useCallback(async (
    employeeId?: string,
    options?: { limit?: number; includeExpired?: boolean }
  ) => {
    if (!org?.id) return [];
    setLoading(true);
    let query = supabase
      .from('announcements')
      .select(`
        *,
        creator:employees!created_by(first_name, last_name, profile_photo_url),
        department:departments(name),
        designation:designations(title)
      `)
      .eq('org_id', org.id)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false });

    if (!options?.includeExpired) {
      query = query.or(`expires_at.is.null,expires_at.gte.${new Date().toISOString()}`);
    }
    if (options?.limit) query = query.limit(options.limit);

    const { data, error } = await query;
    if (error) { setLoading(false); return []; }

    if (employeeId && data?.length) {
      const { data: reads } = await supabase
        .from('announcement_reads')
        .select('announcement_id')
        .eq('org_id', org.id)
        .eq('employee_id', employeeId)
        .in('announcement_id', data.map(a => a.id));

      const readSet = new Set((reads || []).map(r => r.announcement_id));
      const enriched = data.map(a => ({ ...a, is_read: readSet.has(a.id) })) as Announcement[];
      setAnnouncements(enriched);
      setUnreadCount(enriched.filter(a => !a.is_read).length);
      setLoading(false);
      return enriched;
    }

    setAnnouncements((data || []) as Announcement[]);
    setLoading(false);
    return (data || []) as Announcement[];
  }, [org]);

  const markAsRead = useCallback(async (
    announcementId: string,
    employeeId: string
  ) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const { error } = await supabase
      .from('announcement_reads')
      .upsert({
        org_id: org.id,
        announcement_id: announcementId,
        employee_id: employeeId,
        read_at: new Date().toISOString(),
      }, { onConflict: 'announcement_id,employee_id' });

    if (!error) {
      setAnnouncements(prev =>
        prev.map(a => a.id === announcementId ? { ...a, is_read: true } : a)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    return { error };
  }, [org]);

  const markAllAsRead = useCallback(async (
    employeeId: string,
    announcementIds: string[]
  ) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const rows = announcementIds.map(id => ({
      org_id: org.id,
      announcement_id: id,
      employee_id: employeeId,
      read_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from('announcement_reads')
      .upsert(rows, { onConflict: 'announcement_id,employee_id' });

    if (!error) {
      setAnnouncements(prev => prev.map(a => ({ ...a, is_read: true })));
      setUnreadCount(0);
    }
    return { error };
  }, [org]);

  const upsertAnnouncement = useCallback(async (
    announcement: Partial<Announcement>
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('announcements')
      .upsert({ org_id: org.id, ...announcement } as any)
      .select(`
        *,
        creator:employees!created_by(first_name, last_name, profile_photo_url)
      `)
      .single();
    if (!error) {
      const typedData = data as unknown as Announcement;
      setAnnouncements(prev => {
        const idx = prev.findIndex(a => a.id === typedData.id);
        return idx >= 0 ? prev.map(a => a.id === typedData.id ? typedData : a) : [typedData, ...prev];
      });
    }
    return { data, error };
  }, [org]);

  const deleteAnnouncement = useCallback(async (id: string) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const { error } = await supabase
      .from('announcements').delete()
      .eq('id', id).eq('org_id', org.id);
    if (!error) setAnnouncements(prev => prev.filter(a => a.id !== id));
    return { error };
  }, [org]);

  const togglePin = useCallback(async (id: string, currentPinned: boolean) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const { error } = await supabase
      .from('announcements')
      .update({ is_pinned: !currentPinned })
      .eq('id', id).eq('org_id', org.id);
    if (!error) {
      setAnnouncements(prev =>
        prev.map(a => a.id === id ? { ...a, is_pinned: !currentPinned } : a)
      );
    }
    return { error };
  }, [org]);

  return {
    announcements, unreadCount, loading,
    fetchAnnouncements, markAsRead, markAllAsRead,
    upsertAnnouncement, deleteAnnouncement, togglePin,
  };
}
