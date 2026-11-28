import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface BlockedUser {
  id: string;
  blocked_id: string;
  created_at: string;
}

export const useBlockedUsers = (userId: string | undefined) => {
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchBlocked = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('blocked_users')
        .select('id, blocked_id, created_at')
        .eq('blocker_id', userId);
      if (error) throw error;
      setBlockedUsers(data || []);
    } catch (err) {
      console.error("Error fetching blocked users:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchBlocked();
  }, [fetchBlocked]);

  const isBlocked = useCallback(
    (targetId: string) => blockedUsers.some((b) => b.blocked_id === targetId),
    [blockedUsers]
  );

  const blockUser = useCallback(
    async (blockedId: string, reason?: string) => {
      if (!userId) return false;
      if (blockedId === userId) {
        toast({ title: "You can't block yourself", variant: "destructive" });
        return false;
      }
      try {
        const { error } = await supabase.from('blocked_users').insert({
          blocker_id: userId,
          blocked_id: blockedId,
          reason: reason || null,
        });
        if (error) {
          if (error.code === '23505') {
            toast({ title: "User already blocked" });
            return true;
          }
          throw error;
        }
        toast({ title: "User blocked", description: "You won't see their content anymore." });
        await fetchBlocked();
        return true;
      } catch (err) {
        toast({ title: "Error blocking user", description: (err as Error).message, variant: "destructive" });
        return false;
      }
    },
    [userId, fetchBlocked]
  );

  const unblockUser = useCallback(
    async (blockedId: string) => {
      if (!userId) return false;
      try {
        const { error } = await supabase
          .from('blocked_users')
          .delete()
          .eq('blocker_id', userId)
          .eq('blocked_id', blockedId);
        if (error) throw error;
        toast({ title: "User unblocked" });
        await fetchBlocked();
        return true;
      } catch (err) {
        toast({ title: "Error unblocking user", description: (err as Error).message, variant: "destructive" });
        return false;
      }
    },
    [userId, fetchBlocked]
  );

  const blockedIds = blockedUsers.map((b) => b.blocked_id);

  return { blockedUsers, blockedIds, loading, isBlocked, blockUser, unblockUser, refetch: fetchBlocked };
};
