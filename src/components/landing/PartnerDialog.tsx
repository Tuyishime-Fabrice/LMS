import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const empty = { name: "", email: "", phone: "", organization: "", message: "" };

/** Partnership request form. Requests are reviewed under Partner requests in the admin area. */
export const PartnerDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (field: keyof typeof empty) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.organization) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("partner_requests").insert({
        name: form.name,
        email: form.email,
        phone: form.phone,
        organization: form.organization,
        message: form.message || null,
      });
      if (error) throw error;
      setSent(true);
      setForm(empty);
    } catch (error) {
      console.error("Error submitting partner request:", error);
      toast.error("Failed to submit request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) setSent(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {sent ? (
          <div className="py-4 text-center">
            <span className="animate-confirm mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-lime text-forest"><Check className="h-6 w-6" /></span>
            <DialogTitle>Request sent</DialogTitle>
            <DialogDescription className="mt-2">We'll get back to you within 24 hours.</DialogDescription>
            <Button className="mt-6 w-full" onClick={() => handleOpenChange(false)}>Close</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Partner with us</DialogTitle>
              <DialogDescription>Join the organisations transforming Africa's data landscape.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="partner-name">Full name</Label>
                  <Input id="partner-name" autoComplete="name" required value={form.name} onChange={set("name")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="partner-org">Organisation</Label>
                  <Input id="partner-org" autoComplete="organization" required value={form.organization} onChange={set("organization")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="partner-email">Work email</Label>
                  <Input id="partner-email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="partner-phone">Phone number</Label>
                  <Input id="partner-phone" type="tel" autoComplete="tel" required value={form.phone} onChange={set("phone")} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="partner-message">How can we help? <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Textarea id="partner-message" rows={4} value={form.message} onChange={set("message")} />
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={submitting}>{submitting ? "Sending..." : "Send request"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
