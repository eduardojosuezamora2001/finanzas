
document.querySelectorAll(".tab").forEach((boton) => {
    boton.addEventListener("click", () => {
        const panelObjetivo = boton.dataset.target;

        document.querySelectorAll(".tab").forEach((tab) => {
            tab.setAttribute("aria-selected", "false");
        });

        document.querySelectorAll(".tab-panel").forEach((panel) => {
            panel.classList.remove("is-active");
        });

        boton.setAttribute("aria-selected", "true");
        document.getElementById(panelObjetivo).classList.add("is-active");
    });
});