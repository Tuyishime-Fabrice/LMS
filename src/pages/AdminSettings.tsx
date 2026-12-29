import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { PageHeader, PageSkeleton } from "@/components/shell/page";
import { SettingsGroup, SettingsRow } from "@/components/settings/AccountSettings";

const AdminSettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    siteName: "DataPlus Learning",
    requireTeacherApproval: true,
    requireCourseApproval: false,
    maintenanceMode: false,
  });

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        toast.error("Access denied");
        navigate("/");
        return;
      }

      await loadSettings();
    } catch (error: any) {
      console.error("Error:", error);
      navigate("/");
    }
  };

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*");

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach((setting) => {
        settingsMap[setting.key] = setting.value;
      });

      setSettings({
        siteName: settingsMap.site_name || "DataPlus Learning",
        requireTeacherApproval: settingsMap.require_teacher_approval || true,
        requireCourseApproval: settingsMap.require_course_approval || false,
        maintenanceMode: settingsMap.maintenance_mode || false,
      });
    } catch (error: any) {
      console.error("Error loading settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const updates = [
        { key: "site_name", value: settings.siteName },
        { key: "require_teacher_approval", value: settings.requireTeacherApproval },
        { key: "require_course_approval", value: settings.requireCourseApproval },
        { key: "maintenance_mode", value: settings.maintenanceMode },
      ];

      for (const update of updates) {
        await supabase
          .from("system_settings")
          .upsert({ key: update.key, value: JSON.stringify(update.value) });
      }

      toast.success("Settings saved successfully");
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <AppShell role="admin"><PageSkeleton stats={false} /></AppShell>;
  }

  const toggle = (key: "requireTeacherApproval" | "requireCourseApproval" | "maintenanceMode") => (
    <Switch id={key} checked={settings[key]} onCheckedChange={(checked) => setSettings({ ...settings, [key]: checked })} />
  );

  return (
    <AppShell role="admin">
      <PageHeader
        title="Settings"
        description="Platform name, approvals and maintenance."
        actions={<Button onClick={saveSettings} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>}
      />

      <SettingsGroup title="General" description="Basic platform configuration.">
        <SettingsRow label="Site name" htmlFor="site-name">
          <Input
            id="site-name"
            className="sm:w-80"
            value={settings.siteName}
            onChange={(event) => setSettings({ ...settings, siteName: event.target.value })}
          />
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title="Approvals" description="What an admin has to approve before it goes live.">
        <SettingsRow label="New teachers" description="New teachers need admin approval." htmlFor="requireTeacherApproval">{toggle("requireTeacherApproval")}</SettingsRow>
        <SettingsRow label="New courses" description="New courses need admin approval." htmlFor="requireCourseApproval">{toggle("requireCourseApproval")}</SettingsRow>
      </SettingsGroup>

      <SettingsGroup title="Maintenance" description="For planned work on the platform.">
        <SettingsRow label="Maintenance mode" description="Turns off public access while it is on." htmlFor="maintenanceMode">{toggle("maintenanceMode")}</SettingsRow>
      </SettingsGroup>
    </AppShell>
  );
};

export default AdminSettings;
