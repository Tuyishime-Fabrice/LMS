import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, LogOut } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/shell/AppShell";
import type { AppRole } from "@/components/shell/navigation";
import { InitialsAvatar, PageHeader } from "@/components/shell/page";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppAuth } from "@/contexts/AuthContext";

/** A group of settings: what it is on the left, the controls on the right. */
export function SettingsGroup({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t py-8 first:border-t-0 first:pt-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-card-title">{title}</h2>
        {description && <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      <div className="surface divide-y">{children}</div>
    </section>
  );
}

/** One setting with its control at the end of the row. */
export function SettingsRow({ label, description, htmlFor, children }: { label: ReactNode; description?: ReactNode; htmlFor?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        {htmlFor ? <Label htmlFor={htmlFor} className="text-sm font-semibold text-forest">{label}</Label> : <p className="text-sm font-semibold text-forest">{label}</p>}
        {description && <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}

const policies = [
  { to: "/privacy-policy", key: "site.footer.privacy", label: "Privacy policy" },
  { to: "/terms-of-service", key: "site.footer.terms", label: "Terms of service" },
];

/** Account settings for learners and teachers: identity, language, password, policies, sign out. */
export function AccountSettings({ role }: { role: Extract<AppRole, "student" | "teacher"> }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useAppAuth();
  const language = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const handleLanguageChange = (value: string) => {
    localStorage.setItem("language", value);
    void i18n.changeLanguage(value);
    document.documentElement.lang = value;
    toast.success(`${t("settings.languageChanged")} ${value === "en" ? t("settings.english") : t("settings.french")}`);
  };

  const handleResetPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!resetEmail) {
      toast.error(t("settings.enterEmailError"));
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) throw error;
      toast.success(t("settings.resetEmailSent"));
      setResetOpen(false);
      setResetEmail("");
    } catch (error) {
      toast.error((error as Error).message || t("studentSettings.failedToSendReset"));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success(t("settings.signOutSuccess"));
      navigate("/auth");
    } catch (error) {
      toast.error((error as Error).message || t("studentSettings.failedToSignOut"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell role={role}>
      <PageHeader title={t("settings.settings")} description={t("settings.manageAccount")} />

      <SettingsGroup title={t("settings.account")} description={t("settings.nameHint", "Change your name from the menu on your picture, top right.")}>
        <div className="flex items-center gap-4 px-5 py-5">
          <InitialsAvatar name={profile?.full_name || profile?.email} src={profile?.avatar_url} className="h-14 w-14 text-base" />
          <div className="min-w-0">
            <p className="truncate text-card-title">{profile?.full_name}</p>
            <p className="truncate text-sm leading-6 text-muted-foreground">{profile?.email}</p>
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title={t("settings.language")} description={t("settings.chooseLanguage")}>
        <SettingsRow label={t("settings.language")} htmlFor="language">
          <Select value={language} onValueChange={handleLanguageChange}>
            <SelectTrigger id="language" className="w-full sm:w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="en">{t("settings.english")}</SelectItem>
              <SelectItem value="fr">{t("settings.french")}</SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t("settings.security")} description={t("settings.passwordSecurity")}>
        <SettingsRow label={t("settings.resetPassword")} description={t("teacher.settings.sendResetLink")}>
          <Dialog open={resetOpen} onOpenChange={(open) => { setResetOpen(open); if (open) setResetEmail(profile?.email || ""); }}>
            <DialogTrigger asChild><Button variant="outline">{t("settings.resetPassword")}</Button></DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("settings.resetPassword")}</DialogTitle>
                <DialogDescription>{t("teacher.settings.enterEmailForReset")}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleResetPassword} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">{t("auth.email")}</Label>
                  <Input id="reset-email" type="email" autoComplete="email" value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setResetOpen(false)}>{t("common.cancel")}</Button>
                  <Button type="submit" disabled={busy}>{busy ? t("teacher.settings.sending") : t("settings.sendResetLink")}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t("studentSettings.privacyLegal")} description={t("studentSettings.reviewPolicies")}>
        {policies.map((policy) => (
          <Link
            key={policy.to}
            to={policy.to}
            className="flex items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-forest transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-leaf/50"
          >
            {t(policy.key, policy.label)}
            <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </SettingsGroup>

      <SettingsGroup title={t("settings.signOut")} description={t("teacher.settings.signOutAccount")}>
        <SettingsRow label={t("settings.signOut")} description={t("settings.signOutHint", "You will need your email and password to come back.")}>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructiveOutline"><LogOut />{t("settings.signOut")}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("settings.signOutConfirm")}</AlertDialogTitle>
                <AlertDialogDescription>{t("studentSettings.signOutRedirect")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction onClick={handleSignOut} disabled={busy}>
                  {busy ? t("studentSettings.signingOut") : t("settings.signOut")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SettingsRow>
      </SettingsGroup>
    </AppShell>
  );
}
