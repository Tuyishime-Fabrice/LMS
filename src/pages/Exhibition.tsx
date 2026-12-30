import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ExternalLink, GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageIntro, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, InitialsAvatar, SkeletonBlock } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

type ExhibitionProject = {
  id: string;
  student_name: string;
  student_image_url: string | null;
  course_name: string;
  project_title: string;
  project_description: string;
  course_score: number;
  achievements: string[];
  technologies: string[];
  project_link: string | null;
  is_featured: boolean;
  display_order: number;
  // Capstone framework
  problem_definition: string | null;
  data_evidence: string | null;
  tools_methods: string | null;
  analysis: string | null;
  recommendations: string | null;
};

const stages = [
  { field: "problem_definition", label: "Problem definition" },
  { field: "data_evidence", label: "Data and evidence" },
  { field: "tools_methods", label: "Tools and methods" },
  { field: "analysis", label: "Analysis" },
  { field: "recommendations", label: "Recommendations" },
] as const;

const Project = ({ project }: { project: ExhibitionProject }) => {
  const framework = stages.filter((stage) => project[stage.field]);
  return (
    <article className="grid gap-x-14 gap-y-8 border-t py-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:py-16">
      <div>
        <div className="flex items-center gap-4">
          <InitialsAvatar name={project.student_name} src={project.student_image_url} className="h-14 w-14 text-base" />
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-6 text-forest">{project.student_name}</p>
            <p className="text-sm leading-5 text-muted-foreground">{project.course_name}</p>
          </div>
        </div>
        <dl className="mt-6 space-y-5 text-sm leading-6">
          <div>
            <dt className="text-muted-foreground">Course score</dt>
            <dd className="tabular font-display text-2xl font-semibold tracking-[-0.02em] text-forest">{project.course_score}%</dd>
          </div>
          {project.technologies?.length > 0 && (
            <div>
              <dt className="text-muted-foreground">Built with</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {project.technologies.map((tech) => (
                  <span key={tech} className="rounded-md bg-sage/50 px-2 py-0.5 text-[0.8125rem] font-medium text-forest">{tech}</span>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div>
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.025em] text-forest sm:text-[2rem]">{project.project_title}</h2>
        <p className="mt-4 max-w-3xl text-[1.0625rem] leading-8 text-slate-green">{project.project_description}</p>

        {framework.length > 0 && (
          <ol className="surface mt-8 divide-y">
            {framework.map((stage, index) => (
              <li key={stage.field} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[12rem_1fr] sm:px-6">
                <h3 className="font-semibold text-forest"><span className="tabular mr-2.5 font-medium text-muted-foreground">{index + 1}</span>{stage.label}</h3>
                <p className="text-[0.9375rem] leading-7 text-slate-green">{project[stage.field]}</p>
              </li>
            ))}
          </ol>
        )}

        {project.achievements?.length > 0 && (
          <ul className="mt-7 space-y-2">
            {project.achievements.map((achievement) => (
              <li key={achievement} className="flex gap-3 text-[0.9375rem] leading-6 text-foreground">
                <Check className="mt-1 h-4 w-4 shrink-0 text-success" aria-hidden />
                {achievement}
              </li>
            ))}
          </ul>
        )}

        {project.project_link && (
          <Button asChild variant="outline" size="lg" className="mt-8">
            <a href={project.project_link} target="_blank" rel="noopener noreferrer">
              View the full project
              <ExternalLink />
            </a>
          </Button>
        )}
      </div>
    </article>
  );
};

const Exhibition = () => {
  const [projects, setProjects] = useState<ExhibitionProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const { data, error } = await supabase
          .from("exhibition_projects")
          .select("*")
          .order("display_order", { ascending: true });
        if (error) throw error;
        setProjects(data || []);
      } catch (error) {
        console.error("Error fetching projects:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  return (
    <SiteLayout>
      <PageIntro
        title="Capstone exhibition"
        description="Real problems, worked through from question to recommendation by DATA+ students."
      />
      <div className="page-x pb-16" aria-busy={loading}>
        {loading ? (
          <div className="space-y-6">{[1, 2].map((item) => <SkeletonBlock key={item} className="h-96 rounded-xl" />)}</div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="The first projects are on their way"
            description="Finished capstones appear here once a cohort graduates."
            action={<Button asChild variant="outline"><Link to="/courses">See open courses</Link></Button>}
          />
        ) : (
          projects.map((project) => <Project key={project.id} project={project} />)
        )}
      </div>

      <section className="bg-lime">
        <div className="page-x flex flex-col gap-8 py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
          <h2 className="text-heading max-w-xl">Ready to build your own capstone?</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link to="/signup">Enrol now<ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="ghost" className="border border-forest/30 hover:border-forest/60"><Link to="/courses">View all courses</Link></Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
};

export default Exhibition;
