import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shell/page";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface ScholarshipApplyDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    courseId: string;
    courseTitle: string;
    onSubmitted?: () => void;
}

export function ScholarshipApplyDialog({
    open,
    onOpenChange,
    courseId,
    courseTitle,
    onSubmitted,
}: ScholarshipApplyDialogProps) {
    const { user, profile } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [fullName, setFullName] = useState(profile?.full_name || "");
    const [email, setEmail] = useState(user?.email || "");
    const [phone, setPhone] = useState("");
    const [organisation, setOrganisation] = useState("");
    const [motivation, setMotivation] = useState("");
    const [incomeBand, setIncomeBand] = useState("");

    const handleSubmit = async () => {
        if (!user) {
            toast({ title: "Sign in required", description: "Please log in to apply.", variant: "destructive" });
            return;
        }
        if (!fullName.trim() || !email.trim() || !motivation.trim()) {
            toast({ title: "Missing fields", description: "Please complete all required fields.", variant: "destructive" });
            return;
        }
        if (motivation.trim().split(/\s+/).length > 300) {
            toast({ title: "Too long", description: "Motivation must be 300 words or fewer.", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            const { error } = await supabase.from("scholarship_applications").insert({
                course_id: courseId,
                student_id: user.id,
                full_name: fullName.trim(),
                email: email.trim(),
                phone: phone.trim() || null,
                organisation: organisation.trim() || null,
                motivation: motivation.trim(),
                income_band: incomeBand || null,
                status: "pending",
            });

            if (error) throw error;

            toast({
                title: "Application submitted",
                description: "We will email you when your scholarship is reviewed.",
            });
            onOpenChange(false);
            onSubmitted?.();
        } catch (error: any) {
            toast({
                title: "Could not submit",
                description: error.message?.includes("duplicate")
                    ? "You already have an application for this course."
                    : error.message,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const words = motivation.trim().split(/\s+/).filter(Boolean).length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Apply for a scholarship</DialogTitle>
                    <DialogDescription>{courseTitle}</DialogDescription>
                </DialogHeader>
                <form onSubmit={(event) => { event.preventDefault(); void handleSubmit(); }} className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Full name" htmlFor="scholarship-name" required>
                            <Input id="scholarship-name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} />
                        </Field>
                        <Field label="Email" htmlFor="scholarship-email" required>
                            <Input id="scholarship-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                        </Field>
                        <Field label="Phone" htmlFor="scholarship-phone">
                            <Input id="scholarship-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
                        </Field>
                        <Field label="Organisation" htmlFor="scholarship-organisation">
                            <Input id="scholarship-organisation" autoComplete="organization" value={organisation} onChange={(event) => setOrganisation(event.target.value)} />
                        </Field>
                    </div>
                    <Field label="Income" htmlFor="scholarship-income">
                        <Select value={incomeBand} onValueChange={setIncomeBand}>
                            <SelectTrigger id="scholarship-income"><SelectValue placeholder="Choose a range" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low income</SelectItem>
                                <SelectItem value="medium">Medium income</SelectItem>
                                <SelectItem value="high">Higher income</SelectItem>
                                <SelectItem value="prefer_not">Prefer not to say</SelectItem>
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field
                        label="Why do you need this scholarship?"
                        htmlFor="scholarship-motivation"
                        required
                        hint={<span className={words > 300 ? "text-destructive-ink" : undefined}>{words} of 300 words</span>}
                    >
                        <Textarea
                            id="scholarship-motivation"
                            rows={6}
                            value={motivation}
                            onChange={(event) => setMotivation(event.target.value)}
                            placeholder="Say how the course will help you, and why you cannot pay for it."
                        />
                    </Field>
                    <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Sending..." : "Send application"}</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
