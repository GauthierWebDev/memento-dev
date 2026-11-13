import { usePageContext } from "vike-solid/usePageContext";

export default function Page() {
  const pageContext = usePageContext();
  const isNotFound = () => pageContext.is404;

  return (
    <main id="contenu" tabindex="-1" class="md-page pt-8 focus:outline-none">
      <div class="md-prose">
        <h1>{isNotFound() ? "Page introuvable" : "Une erreur est survenue"}</h1>
        <p>
          {isNotFound()
            ? "Cette page n'existe pas ou a été déplacée."
            : "Réessaie dans un instant ; si le problème persiste, signale-le."}
        </p>
        <p>
          <a href="/">Retour à l'accueil</a>
        </p>
      </div>
    </main>
  );
}
