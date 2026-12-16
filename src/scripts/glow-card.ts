// Le halo des cartes `.glow-card` suit le pointeur : sans JavaScript, il reste centré en haut de la carte.
for (const card of document.querySelectorAll<HTMLElement>(".glow-card")) {
	card.addEventListener("pointermove", (event) => {
		const bounds = card.getBoundingClientRect();
		card.style.setProperty("--glow-x", `${event.clientX - bounds.left}px`);
		card.style.setProperty("--glow-y", `${event.clientY - bounds.top}px`);
	});
}
