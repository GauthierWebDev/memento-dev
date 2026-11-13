import { usePageContext } from "vike-solid/usePageContext";

export default function Page() {
  const pageContext = usePageContext();
  const isNotFound = () => pageContext.is404;

  return <h1>{isNotFound() ? "Page introuvable" : "Une erreur est survenue"}</h1>;
}
