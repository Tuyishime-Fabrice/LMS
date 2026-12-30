import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { fetchSuspensionStatus } from "@/lib/fetchProfile";

export const SuspensionDialog = () => {
  const [open, setOpen] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState("");

  useEffect(() => {
    checkSuspensionStatus();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        window.setTimeout(() => {
          checkSuspensionStatus();
        }, 100);
      } else {
        setOpen(false);
      }
    });

    // Check suspension status every 30 seconds
    const interval = setInterval(() => {
      checkSuspensionStatus();
    }, 30000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const checkSuspensionStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setOpen(false);
        return;
      }

      const { data: profile, error } = await fetchSuspensionStatus(user.id);

      if (error) {
        console.error("Error checking suspension:", error);
        return;
      }

      if (profile?.is_suspended) {
        setSuspensionReason(profile.suspension_reason || "No reason provided");
        setOpen(true);
      } else {
        setOpen(false);
      }
    } catch (error) {
      console.error("Error checking suspension:", error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

  return (
    <AlertDialog open={open}>
      <AlertDialogContent onEscapeKeyDown={(event) => event.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Your account is suspended</AlertDialogTitle>
          <AlertDialogDescription>
            An administrator suspended this account. If you think this is a mistake, contact support.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="rounded-lg bg-destructive-surface px-4 py-3 text-sm leading-6">
          <p className="font-semibold text-destructive-ink">Reason</p>
          <p className="text-foreground/90">{suspensionReason}</p>
        </div>
        <AlertDialogFooter>
          <Button onClick={handleSignOut}>Sign out</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
