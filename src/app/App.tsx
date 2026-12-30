import { useState } from "react";
import Aperture from "./site/Aperture";
import About from "./site/About";
import Activities from "./site/Activities";
import Contact from "./site/Contact";
import DayBar from "./site/DayBar";
import EquipmentShowcaseSection from "./site/EquipmentShowcaseSection";
import EventManagementSection from "./site/EventManagementSection";
import FAQ from "./site/FAQ";
import Food from "./site/Food";
import Gallery from "./site/Gallery";
import Hero from "./site/Hero";
import { MotionBar } from "./site/MotionBar";
import Packs from "./site/Packs";
import Reservation from "./site/Reservation";
import { published } from "../lib/snapshot";
import Shell from "./site/Shell";
import Testimonials from "./site/Testimonials";
import { Crest, Dunes, Forest, NightCamp, River } from "./site/scenery";
import { RopeBridge, Sky } from "./site/world";

export default function App() {
  const [hasEquipment, setHasEquipment] = useState(!!published("materiels")?.length);
  return (
    <Shell path="/" page="Accueil" hasEquipment={hasEquipment}>
      <MotionBar />
      <Hero />
      <Aperture />
      {/* « Une journée chez Yakoo », du lever du soleil au feu de camp.
          Tout ce qui se réserve vient avant le formulaire. */}
      <Crest to="#fff" back="#F5A623" />
      <About />
      <RopeBridge />
      <Activities />
      <River from="#FFF1D6" to="#fff" />
      <EquipmentShowcaseSection onLoaded={(n) => setHasEquipment(n > 0)} />
      <Forest from="#fff" />
      <EventManagementSection />
      <Crest to="#FFF1D6" back="#6C7BA0" shape={1} />
      <Food />
      <Packs />
      <Dunes from="#F8F8F8" />
      <Reservation />
      {/* Les preuves, puis les détails pratiques */}
      <Sky />
      <Gallery />
      <Testimonials />
      <FAQ />
      <Forest from="#fff" dusk />
      <Contact />
      <NightCamp />
      <DayBar />
    </Shell>
  );
}
