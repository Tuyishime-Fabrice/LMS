import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { InitialsAvatar, SkeletonBlock } from "@/components/shell/page";
import { cn } from "@/lib/utils";

type Testimonial = {
    id: string;
    student_name: string;
    student_image_url: string | null;
    testimonial_text: string;
    profession: string | null;
    programs_participated: string | null;
    career_impact: string | null;
    rating: number;
};

export const TestimonialsSection = () => {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTestimonials = async () => {
            try {
                const { data, error } = await supabase
                    .from("testimonials")
                    .select("id, student_name, student_image_url, testimonial_text, profession, programs_participated, career_impact, rating")
                    .eq("is_featured", true)
                    .order("display_order", { ascending: true });

                if (error) throw error;
                setTestimonials(data || []);
            } catch (err) {
                console.error("Error fetching testimonials:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTestimonials();
    }, []);

    if (!loading && testimonials.length === 0) return null;
    // One voice gets the room; the rest sit beside and below it.
    const feature = testimonials.length >= 3;

    return (
        <section className="border-t py-20 lg:py-28">
            <div className="page-x">
                <h2 className="text-heading">What our graduates say</h2>
                <p className="text-lead mt-4 max-w-xl">Stories from professionals who changed how they work through our programmes.</p>

                <ul className={cn("mt-10 grid gap-5", testimonials.length === 1 ? "max-w-3xl" : "md:grid-cols-2 lg:grid-cols-3")} aria-busy={loading}>
                    {loading
                        ? [1, 2, 3].map((item) => <li key={item}><SkeletonBlock className="h-72 rounded-xl" /></li>)
                        : testimonials.map((item, index) => <Testimony key={item.id} testimonial={item} large={feature && index === 0} />)}
                </ul>
            </div>
        </section>
    );
};

const Testimony = ({ testimonial: item, large }: { testimonial: Testimonial; large: boolean }) => (
    <li className={cn("flex flex-col rounded-xl p-6 sm:p-7", large ? "on-forest bg-forest text-white md:col-span-2 lg:row-span-2 lg:p-10" : "border bg-card")}>
        <blockquote className={cn(large ? cn("font-display text-xl font-medium leading-9 tracking-[-0.02em] sm:text-2xl sm:leading-10", item.testimonial_text.length < 160 ? "lg:text-[2.25rem] lg:leading-[1.3]" : "lg:text-[1.625rem] lg:leading-[1.5]") : "text-base leading-7 text-foreground")}>
            {item.testimonial_text}
        </blockquote>
        {item.career_impact && (
            <p className={cn("mt-5 border-l-[3px] pl-4 text-[0.9375rem] leading-7", large ? "border-lime text-white/85" : "border-eucalyptus text-slate-green")}>
                <span className="font-semibold">Career impact: </span>{item.career_impact}
            </p>
        )}
        <div className="mt-auto flex items-center gap-3.5 pt-8">
            <InitialsAvatar name={item.student_name} src={item.student_image_url} className="h-12 w-12 bg-sage text-sm" />
            <div className="min-w-0">
                <p className={cn("font-semibold", large ? "text-white" : "text-forest")}>{item.student_name}</p>
                {(item.profession || item.programs_participated) && (
                    <p className={cn("text-sm leading-5", large ? "text-white/70" : "text-muted-foreground")}>
                        {[item.profession, item.programs_participated].filter(Boolean).join(" · ")}
                    </p>
                )}
            </div>
        </div>
    </li>
);
