"use strict";
// Los capítulos se corresponden con la pista del MP4. El texto se guarda con la app sin descargar el vídeo.
(()=>{
  const chapters=[
    [0,"hero","El reto del puente","Defiende el puente con el Imperio antes de que lleguen los orcos. Prepara dos listas de 1.000 puntos y juega en La vega del puente. Puedes practicar cada maniobra por separado."],
    [18,"estilo","Elige cómo jugar","Prepara la lista en Ejércitos. Abre Pizarra para jugar a mano o Solo para enfrentarte a la máquina. En Opciones puedes elegir entre la interfaz táctica y la clásica."],
    [43,"nombre","Tu primera lista","Elige Imperio, escribe «Guardia del puente» y marca 1.000 puntos. Pulsa Añadir mínimos, busca Ballesteros y añade un hechicero si tienes puntos. Revisa los avisos y la ruptura. Pulsa Guardar lista."],
    [77,"vega","Prepara el terreno","En Pizarra abre Mesa → Escenarios → Originales. Elige La vega del puente y aplica el escenario. Prueba la rejilla y la vista cenital. Para una carretera, pulsa Trazar en la mesa, marca los giros y termina el trazado. Bloquea el terreno con el candado."],
    [107,"ambos","Despliega y empieza el registro","En Ejércitos pulsa Desplegar y elige Azul. Abre la lista de orcos y despliega en Rojo. Si repites un color, sustituyes sus tropas. Coloca las filas a mano y activa Archivo → Registrar partida."],
    [134,"perfil","Mira, mide y mueve","En Mover toca una unidad y pulsa su nombre para ver el perfil. Acerca la mesa con la rueda o separando dos dedos. Arrastra con un dedo. Verde indica el paso ordinario y rojo que lo superas. Puedes soltar la pieza igualmente y deshacer el movimiento."],
    [166,"gira12","Gira hacia el enemigo","En Mover haz doble clic o doble toque sobre la unidad. Arrastra la flecha dorada. La marca azul indica la dirección inicial. Ajusta el último grado y revisa cuánto recorre la peana más alejada. Pulsa Aplicar o cierra para cancelar."],
    [201,"columna","Ordena a la brigada","En Brigada elige de dos a cuatro unidades en contacto y pulsa Agrupar. En Formación alterna entre columna y línea. En Órdenes selecciona al general, pulsa Mando, elige la brigada y tira dos dados. Si tiene éxito, mueve el grupo."],
    [237,"cargavalida","Comprueba una carga","Abre Cargas, elige la maniobra y señala al atacante y luego al objetivo. Revisa el ángulo, la distancia y los obstáculos. Pulsa Cargar si la posición es válida. Para resolver una excepción vuelve a Mover."],
    [264,"plantilla","Disparo y magia","En Disparo y magia selecciona a los ballesteros, pulsa Disparar y elige un blanco. Comprueba visión, alcance y cobertura. Tira y resuelve la armadura. Para un hechizo selecciona al hechicero, abre Magia, coloca la plantilla y pulsa Lanzar. Comprueba la dificultad y tira."],
    [302,"puntos","Cierra el turno","En Combate revisa apoyos y bajas. En Pieza puedes retirar una peana o marcar confusión. Comprueba puntos y ruptura en Partida. Pasa el turno y fíjate en el color de la cabecera."],
    [329,"cpu2","Sigue a la máquina","En Solo elige los dos ejércitos, despliegue manual y que empiece la máquina. Forma tus brigadas y pulsa Comenzar batalla. Despliega la barra de Solo para ajustar la velocidad o desactivar Seguir la acción. Usa Pausa y Paso para revisar una orden."],
    [364,"atalaya","Prueba un asedio","En Ejércitos abre Preparar asedio, elige La atalaya como defensa y carga el ejemplo. La unidad de la torre cuesta el triple. Consulta el mapa en Mesa → Escenarios → Asedios. Las compras se guardan en la lista. Colocad las piezas y resolved el asedio a mano."],
    [393,"conectados","Invita al rival","Necesitáis un servidor de salas accesible para ambos. GitHub Pages solo aloja la app. En Pizarra → Archivo → Jugar en línea introduce el servidor, alias y bando. Deja sin marcar Crear con mesa vacía para compartir tu tablero. Crea la sesión y envía el enlace en privado. Tu rival solicita plaza y tú aceptas. Mueve una unidad y comprueba las dos vistas."],
    [442,"diario","Guarda lo que importa","La cámara captura toda la mesa. En Archivo puedes descargar el informe en HTML. Para continuar otro día exporta la partida completa en JSON. Usa Importar JSON y Abrir copia para recuperarla. Si solo quieres el terreno, expórtalo desde Escenarios."],
    [482,"girado","Tu turno","Vuelve a La vega del puente. Despliega dos unidades azules, agrúpalas y gira la brigada hacia el puente. Cancela el primer giro y confirma otro. Guarda y abre la copia. Comprueba que las dos unidades siguen juntas y miran al puente."]
  ];
  const dialog=$("tutorial-dialog"),video=$("tutorial-video"),select=$("tutorial-chapter");
  // La locución cambia la duración de cada capítulo. Los tiempos se toman
  // de los marcadores de cada MP4 y se usan también en la guía escrita.
  const starts={
    es:chapters.map(([t])=>t),
    en:[0,18,45,80,111,138,174,209,240,267,303,329,363,393,441,479],
    pt:[0,19,45,81,113,138,176,211,244,269,306,332,368,397,444,480]
  };
  const asset=(name,ext)=>"assets/tutorial/"+name+(locale==="es"?"":"-"+locale)+"."+ext;
  let current=0,reading=false,resumeMusic=false;
  const time=t=>Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
  function chapter(i){
    current=i;
    select.selectedIndex=i;
    $("tutorial-prev").disabled=i===0;
    $("tutorial-next").disabled=i===chapters.length-1;
    if(!reading)return;
    const [,file,title,description]=chapters[i];
    $("tutorial-text").textContent=tr(description);
    const shot=$("tutorial-shot");
    shot.hidden=false;
    shot.alt=tr(title);
    shot.src=$("tutorial-zoom").href=asset(file,"jpg");
    $("tutorial-reader").scrollTop=0;
  }
  $("tutorial-shot").onerror=()=>{$("tutorial-shot").hidden=true};
  function restoreMusic(){
    if(resumeMusic)playMusic();
    resumeMusic=false;
  }
  function play(){
    if(!video.hasAttribute("src")||video.error){
      $("tutorial-error").hidden=true;
      video.src=asset("warmaster","mp4");
    }
    video.currentTime=starts[locale][current];
    video.play().catch(e=>{
      if(e.name!=="AbortError"&&e.name!=="NotAllowedError")$("tutorial-error").hidden=false;
    });
  }
  function mode(guide){
    reading=guide;
    $("tutorial-screen").hidden=guide;
    $("tutorial-reader").hidden=!guide;
    $("tutorial-switch").textContent=tr(guide?"Ver este capítulo":"Guía paso a paso");
    chapter(current);
    if(guide)video.pause();
    else play();
  }
  function open(guide){
    $("tutorial-download").href=asset("warmaster","mp4");
    $("tutorial-subtitles").href=asset("warmaster","srt");
    select.replaceChildren(...chapters.map(([,,title],i)=>new Option(time(starts[locale][i])+" · "+tr(title),i)));
    dialog.showModal();
    mode(guide);
  }
  function jump(i){
    chapter(i);
    if(!reading)play();
  }
  $("help-video").onclick=()=>open(false);
  $("help-guide").onclick=()=>open(true);
  $("tutorial-switch").onclick=()=>mode(!reading);
  $("tutorial-prev").onclick=()=>jump(current-1);
  $("tutorial-next").onclick=()=>jump(current+1);
  select.onchange=()=>jump(select.selectedIndex);
  video.ontimeupdate=()=>{
    if(!dialog.open||reading||video.seeking)return;
    const index=starts[locale].findLastIndex(t=>t<=video.currentTime);
    if(index>=0&&index!==current)chapter(index);
  };
  video.onplay=()=>{
    if(!music.paused){resumeMusic=true;music.pause()}
  };
  video.onpause=restoreMusic;
  video.onerror=()=>{$("tutorial-error").hidden=false;restoreMusic()};
  dialog.addEventListener("close",()=>{
    video.pause();restoreMusic();
    if(video.hasAttribute("src")){video.removeAttribute("src");video.load()}
  });
})();
