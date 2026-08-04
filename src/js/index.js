// ==========================
// Navegación de pestañas
// ==========================

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".tab-panel");

function cambiarPanel(panelId){

    // Ocultar paneles
    panels.forEach(panel=>{
        panel.classList.remove("is-active");
    });

    // Desactivar pestañas
    tabs.forEach(tab=>{
        tab.setAttribute("aria-selected","false");
    });

    // Mostrar panel seleccionado
    const panel=document.getElementById(panelId);

    if(panel){
        panel.classList.add("is-active");
    }

    // Activar pestaña
    const tab=document.querySelector(`.tab[data-target="${panelId}"]`);

    if(tab){
        tab.setAttribute("aria-selected","true");
    }
}

// Eventos
tabs.forEach(tab=>{

    tab.addEventListener("click",()=>{

        cambiarPanel(tab.dataset.target);

    });

});

// Primer panel
cambiarPanel("panel-cargar");