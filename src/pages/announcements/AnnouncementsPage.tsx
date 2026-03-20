import React, { useState, useEffect, useMemo } from 'react';
import { Megaphone, Plus, CheckCheck } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useAnnouncements } from '@/hooks/useAnnouncements';
import AnnouncementCard from '@/components/announcements/AnnouncementCard';
import AnnouncementDetailSheet from '@/components/announcements/AnnouncementDetailSheet';
import CreateAnnouncementModal from '@/components/announcements/CreateAnnouncementModal';
import AnnouncementsSidebar from '@/components/announcements/AnnouncementsSidebar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { cn } from '@/lib/utils';
import type { Announcement } from '@/types';

const typeFilters = ['all', 'general', 'policy', 'event', 'urgent'] as const;

const AnnouncementsPage = () => {
  const { role, orgUser } = useAuth();
  const isHR = ['super_admin', 'hr_admin'].includes(role || '');
  const myEmployeeId = orgUser?.employee_id || '';

  const {
    announcements, unreadCount, loading,
    fetchAnnouncements, markAsRead, markAllAsRead,
    upsertAnnouncement, deleteAnnouncement, togglePin,
  } = useAnnouncements();

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  useEffect(() => {
    fetchAnnouncements(myEmployeeId);
  }, [myEmployeeId]);

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return announcements;
    return announcements.filter(a => a.type === activeFilter);
  }, [announcements, activeFilter]);

  const handleCardClick = async (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setDetailOpen(true);
    if (!announcement.is_read && myEmployeeId) {
      await markAsRead(announcement.id, myEmployeeId);
    }
  };

  const handleMarkAllRead = async () => {
    const unreadIds = announcements.filter(a => !a.is_read).map(a => a.id);
    if (unreadIds.length && myEmployeeId) {
      await markAllAsRead(myEmployeeId, unreadIds);
    }
  };

  const handleEdit = (a: Announcement) => {
    setEditingAnnouncement(a);
    setCreateOpen(true);
    setDetailOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (deleteTarget) {
      await deleteAnnouncement(deleteTarget.id);
      setDeleteTarget(null);
      setDetailOpen(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Announcements"
        description="Company-wide announcements and updates"
        actions={
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="h-4 w-4 mr-1" /> Mark all read
              </Button>
            )}
            {isHR && (
              <Button size="sm" onClick={() => { setEditingAnnouncement(null); setCreateOpen(true); }}>
                <Plus className="h-4 w-4 mr-1" /> New Announcement
              </Button>
            )}
          </div>
        }
      />

      {/* Unread badge + Filter chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {unreadCount > 0 && (
          <Badge className="bg-warning text-warning-foreground">{unreadCount} unread</Badge>
        )}
        {typeFilters.map(f => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={cn(
              'rounded-full px-3 py-1 text-sm font-medium transition-colors capitalize',
              activeFilter === f
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Two column layout */}
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Feed */}
        <div className="flex-1 space-y-3">
          {loading && !announcements.length ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={`No ${activeFilter === 'all' ? '' : activeFilter + ' '}announcements yet`}
              description="Announcements will appear here."
            />
          ) : (
            filtered.map(a => (
              <AnnouncementCard
                key={a.id}
                announcement={a}
                isHR={isHR}
                onClick={() => handleCardClick(a)}
                onEdit={() => handleEdit(a)}
                onDelete={() => setDeleteTarget(a)}
                onTogglePin={() => togglePin(a.id, a.is_pinned)}
              />
            ))
          )}
        </div>

        {/* Sidebar */}
        <div className="w-full shrink-0 lg:w-80">
          <AnnouncementsSidebar isHR={isHR} />
        </div>
      </div>

      {/* Detail sheet */}
      <AnnouncementDetailSheet
        announcement={selectedAnnouncement}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        isHR={isHR}
        onEdit={() => selectedAnnouncement && handleEdit(selectedAnnouncement)}
        onDelete={() => selectedAnnouncement && setDeleteTarget(selectedAnnouncement)}
      />

      {/* Create/Edit modal */}
      <CreateAnnouncementModal
        open={createOpen}
        onClose={() => { setCreateOpen(false); setEditingAnnouncement(null); }}
        editingAnnouncement={editingAnnouncement}
        myEmployeeId={myEmployeeId}
        onSave={upsertAnnouncement}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Announcement"
        description="Are you sure you want to delete this announcement? This action cannot be undone."
        destructive
      />
    </AppShell>
  );
};

export default AnnouncementsPage;
