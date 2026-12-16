import { mdxComponents } from "../mdx";
import CertificationList from "./CertificationList.astro";
import CommunityList from "./CommunityList.astro";
import PlannedTechnos from "./PlannedTechnos.astro";
import TechnoCards from "./TechnoCards.astro";

/** Composants des pages éditoriales : ceux des docs, plus les listes calculées depuis les collections. */
export const pageComponents = { ...mdxComponents, CertificationList, CommunityList, PlannedTechnos, TechnoCards };
