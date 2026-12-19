import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CLINIC } from "@/lib/clinic";
import { getCMSContent, HeroContent, getClinicContact, ClinicContact } from "@/lib/cms";
import { ApprovedReviews } from "@/components/ApprovedReviews";
import { Hero } from "@/components/Hero";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import {
  Eye, CircleDot, Glasses, Building2, Users, Car,
  Clock, Award, HeartHandshake, Microscope, ArrowRight, Phone, MapPin,
  Loader2
} from "lucide-react";
import { apiService, Service } from "@/lib/api";
import { serviceImageMap } from "@/lib/service-images";
import { serviceResponsiveMap } from "@/lib/responsive-images";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { MapEmbed } from "@/components/MapEmbed";

const trustPoints = [
  { icon: Award, title: "Licensed Optometrists", text: "Experienced eye doctors who take time to answer your questions." },
  { icon: Microscope, title: "Modern Testing Equipment", text: "Accurate vision checks, eye pressure testing, and retinal health scans." },
  { icon: HeartHandshake, title: "Friendly, Caring Staff", text: "Clear advice and recommendations tailored to your daily life." },
  { icon: Clock, title: "Convenient Hours", text: "Open Monday through Saturday with minimal wait times." },
];

const Home = () => {
  const [hero, setHero] = useState<HeroContent | null>(null);
  const [hours, setHours] = useState<Record<string, string> | null>(null);
  const [clinic, setClinic] = useState<ClinicContact | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  useEffect(() => {
    const fetchContent = async () => {
      const heroData = await getCMSContent<HeroContent>("hero");
      const hoursData = await getCMSContent<Record<string, string>>("hours");
      const clinicData = await getClinicContact();
      if (heroData) setHero(heroData);
      if (hoursData) setHours(hoursData);
      setClinic(clinicData);

      try {
        const servicesData = await apiService.services.getAll();
        setServices(servicesData || []);
      } catch (err) {
        console.error("Failed to fetch services:", err);
      } finally {
        setLoadingServices(false);
      }
    };
    fetchContent();
  }, []);

  return (
    <Layout>
      <Hero hero={hero} />

      {/* Working hours bar */}
      <section className="bg-slate-50 border-b border-slate-200 py-6">
        <div className="container flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-xs font-bold uppercase tracking-wider text-slate-600">
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Mon - Fri: {hours?.Monday || CLINIC.hours.weekdays} {hours?.Monday_to ? `- ${hours.Monday_to}` : ''}
          </span>
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Sat: {hours?.Saturday || CLINIC.hours.saturday} {hours?.Saturday_to ? `- ${hours.Saturday_to}` : ''}
          </span>
          <a href={`tel:${CLINIC.phones[0]}`} className="flex items-center gap-2 hover:text-primary transition-colors">
            <Phone className="h-4 w-4 text-primary" />
            Call: {CLINIC.phones[0]}
          </a>
        </div>
      </section>

      {/* Services overview */}
      <section className="relative py-20 md:py-28 overflow-hidden bg-white text-slate-900 border-b border-slate-100">
        <div className="container relative z-10">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <Badge className="mb-4 bg-primary/10 text-primary border border-primary/20 px-3.5 py-1 uppercase tracking-widest text-[11px] font-bold">
              Eye Care Services
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">Our Services</h2>
            <p className="text-slate-600 text-base md:text-lg">
              Comprehensive eye exams, prescription glasses, and vision care for all ages.
            </p>
          </div>
          {loadingServices ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm font-medium animate-pulse">Loading services...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="py-20 text-center text-slate-500">
              <p>No services registered currently.</p>
            </div>
          ) : (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => {
                const sImage = serviceImageMap[s.slug] || s.imageUrl;
                const responsive = serviceResponsiveMap[s.slug];
                return (
                  <Link key={s.slug} to="/services" className="group">
                    <Card className="h-full bg-slate-50/50 hover:bg-white border border-slate-200/80 rounded-xl overflow-hidden hover:border-primary/50 hover:shadow-md transition-all duration-300">
                      <div className="h-48 overflow-hidden relative">
                        {responsive ? (
                          <ResponsiveImage
                            sources={responsive.sources}
                            src={responsive.src}
                            srcSet={responsive.srcSet}
                            sizes={responsive.sizes}
                            width={responsive.width}
                            height={responsive.height}
                            alt={s.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => { e.currentTarget.src = "/placeholder.svg"; }}
                          />
                        ) : (
                          <img
                            src={sImage}
                            alt={s.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => { e.currentTarget.src = "/placeholder.svg"; }}
                          />
                        )}
                        <div className="absolute inset-0 bg-slate-950/5 group-hover:bg-slate-950/0 transition-colors duration-300" />
                      </div>
                      <div className="p-6">
                        <h3 className="font-bold text-xl mb-2 text-slate-900 group-hover:text-primary transition-colors">{s.name}</h3>
                        <p className="text-sm text-slate-600 mb-4 leading-relaxed line-clamp-3">{s.shortDescription}</p>
                        <span className="text-sm text-primary font-bold inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          Details <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-slate-50 py-20 md:py-28">
        <div className="container">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Us</h2>
            <p className="text-muted-foreground text-lg">
              Trusted by patients for compassionate and expert eye care.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {trustPoints.map((t) => (
              <Card key={t.title} className="p-6 text-center border border-slate-200/80 rounded-xl shadow-none bg-white hover:border-primary/40 transition-all">
                <div className="mx-auto h-14 w-14 flex items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary mb-5">
                  <t.icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg mb-2 text-slate-900">{t.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <ApprovedReviews />

      {/* Location Section */}
      <section className="container py-20 md:py-28">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-primary font-bold text-sm uppercase tracking-wider mb-4 block">Visit Us</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Find Us in Abuakwa, Kumasi</h2>
            <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
              Our modern facility is conveniently located at {clinic?.address || CLINIC.address}.
            </p>

            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold">Clinic Address</h4>
                  <p className="text-muted-foreground text-sm">{clinic?.address || CLINIC.address}</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold">Working Hours</h4>
                  <p className="text-sm text-muted-foreground">
                    Mon-Fri: {hours?.Monday || "8am"} - {hours?.Monday_to || "5pm"}<br />
                    Sat: {hours?.Saturday || "9am"} - {hours?.Saturday_to || "2pm"}
                  </p>
                </div>
              </div>
            </div>

            <Button asChild variant="outline" size="lg" className="mt-10 rounded-lg font-bold">
              <Link to="/contact">Get Directions</Link>
            </Button>
          </div>

          <MapEmbed
            title="NOVA Eye Care clinic location"
            mapQuery={clinic?.mapQuery || CLINIC.mapQuery || "6.69796,-1.70304"}
            address={clinic?.address || CLINIC.address}
            className="h-[400px] rounded-xl border border-slate-200"
          />
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20">
        <div className="bg-primary rounded-2xl p-10 md:p-20 text-center text-white border border-primary/20 shadow-md">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Ready to see clearly?</h2>
          <p className="text-lg opacity-90 mb-10 max-w-xl mx-auto">
            Book your appointment today and experience the NOVA difference with our expert care.
          </p>
          <Button asChild size="lg" variant="secondary" className="rounded-lg px-10 h-16 font-bold text-lg">
            <Link to="/book">Book an Appointment</Link>
          </Button>
        </div>
      </section>
    </Layout>
  );
};

export default Home;
