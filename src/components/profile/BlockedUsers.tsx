import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import { fetchProfile } from "@/lib/chat";

const BlockedUsers = ({ userId }: { userId: string }) => {
  const { blockedUsers, unblockUser } = useBlockedUsers(userId);
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all(
      blockedUsers.map(async ({ blocked_id }) => [blocked_id, (await fetchProfile(blocked_id, userId)).name]),
    ).then((entries) => setNames(Object.fromEntries(entries)));
  }, [blockedUsers, userId]);

  return (
    <Card className="md:col-span-3">
      <CardHeader>
        <CardTitle>Blocked people</CardTitle>
        <CardDescription>They cannot message you, and you cannot message them.</CardDescription>
      </CardHeader>
      <CardContent>
        {blockedUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">You haven't blocked anyone.</p>
        ) : (
          <ul className="divide-y">
            {blockedUsers.map(({ id, blocked_id, created_at }) => (
              <li key={id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="font-medium">{names[blocked_id] ?? "Student"}</p>
                  <p className="text-xs text-muted-foreground">
                    Blocked on {new Date(created_at).toLocaleDateString()}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => unblockUser(blocked_id)}>
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default BlockedUsers;
