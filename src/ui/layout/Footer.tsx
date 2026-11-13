/** Site footer. */
export function Footer() {
  return (
    <footer class="md-footer">
      <div class="md-page flex flex-wrap items-center justify-between gap-4 pb-0">
        <p class="m-0">
          <span class="font-display text-[20px] text-ink">
            Memento <em class="text-bone-ink">Dev</em>
          </span>{" "}
          — Souviens-toi que tu développeras.
        </p>
        <nav aria-label="Informations légales">
          <ul class="m-0 flex list-none flex-wrap gap-4 p-0">
            <li>
              <a href="/mentions-legales">Mentions légales</a>
            </li>
            <li>
              <a href="/politique-de-confidentialite">Politique de confidentialité</a>
            </li>
          </ul>
        </nav>
        <p class="m-0">
          Réalisé par <a href="https://gauthierdaniels.fr">Gauthier Daniels</a>
        </p>
      </div>
    </footer>
  );
}
