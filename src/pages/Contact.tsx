import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PartnerDialog } from "@/components/landing/PartnerDialog";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";

const MAP_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3987.4876449891844!2d30.089999!3d-1.9536111!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x19dca425d3ddc5b1%3A0x8e8e8e8e8e8e8e8e!2sKimihurura%2C%20Kigali%2C%20Rwanda!5e0!3m2!1sen!2sus!4v1234567890123!5m2!1sen!2sus";

const Contact = () => {
  const [partnerOpen, setPartnerOpen] = useState(false);

  return (
    <SiteLayout>
      <div className="page-x grid gap-x-16 gap-y-14 pb-24 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-20">
        <div>
          <h1 className="text-display text-forest !text-[2.5rem] sm:!text-[3.75rem]">Talk to the team in Kigali</h1>
          <p className="text-lead mt-5 max-w-lg">
            Call or email during working hours, or visit the office. We're here to help you choose a course, plan training
            for your team or sort out a problem with your account.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><a href="tel:+250784857317">Call +250 784 857 317</a></Button>
            <Button asChild size="lg" variant="outline"><a href="mailto:info@dataplusrwanda.com">Send an email</a></Button>
          </div>

          <dl className="mt-12 border-b text-base leading-7">
            <div className="grid gap-1 border-t py-5 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold text-forest">Main office</dt>
              <dd className="text-slate-green">KG 5 Kimihurura, Kigali</dd>
            </div>
            <div className="grid gap-1 border-t py-5 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold text-forest">Email</dt>
              <dd><a className="link" href="mailto:info@dataplusrwanda.com">info@dataplusrwanda.com</a></dd>
            </div>
            <div className="grid gap-1 border-t py-5 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold text-forest">Working hours</dt>
              <dd className="text-slate-green">
                <table className="tabular">
                  <tbody>
                    <tr><th scope="row" className="whitespace-nowrap pr-8 text-left font-normal">Monday to Friday</th><td>8:30 to 17:30</td></tr>
                    <tr><th scope="row" className="pr-6 text-left font-normal">Saturday</th><td>9:00 to 13:00</td></tr>
                    <tr><th scope="row" className="pr-6 text-left font-normal">Sunday</th><td>Closed</td></tr>
                  </tbody>
                </table>
              </dd>
            </div>
          </dl>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-mist max-lg:h-96 lg:min-h-[36rem]">
          <iframe
            src={MAP_URL}
            title="Map showing the DATA+ office in Kimihurura, Kigali"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>
      </div>

      <section className="border-t bg-card">
        <div className="page-x flex flex-col gap-6 py-14 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-forest">Planning training or research for an organisation?</h2>
            <p className="mt-2 text-base leading-7 text-slate-green">Tell us what you need and we'll come back to you within 24 hours.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => setPartnerOpen(true)}>Partner with us</Button>
            <Button asChild size="lg" variant="outline"><Link to="/about">About DATA+<ArrowRight /></Link></Button>
          </div>
        </div>
      </section>
      <PartnerDialog open={partnerOpen} onOpenChange={setPartnerOpen} />
    </SiteLayout>
  );
};

export default Contact;
