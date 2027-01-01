"use strict";

// Cada decisión incluye la pregunta, las opciones en el orden de los pines, una pista y el desenlace.
function missionText(lang){
  const t=(es,en,pt)=>lang==="pt"?pt:lang==="en"?en:es;
  const step=(question,options,hint,why)=>({question,options:options.split("|"),hint,why});
  return {
    initiative:{
      title:t("Salva los cañones","Save the guns","Salva os canhões"),
      topic:t("Iniciativa y evasión","Initiative and evasion","Iniciativa e evasão"),
      steps:[
        step(t("Antes de dar órdenes, ¿ante qué enemigo puede reaccionar tu artillería azul?","Before orders, which enemy can your blue artillery react to?","Antes das ordens, a que inimigo pode reagir a tua artilharia azul?"),
          t("Goblins|Guerreros orcos|Trolls","Goblins|Orc Warriors|Trolls","Goblins|Guerreiros orcs|Trolls"),
          t("El triángulo dorado marca el frente. Descarta a quien quede detrás y compara las distancias entre peanas.","The gold triangle marks the front. Ignore enemies behind you and compare distances between bases.","O triângulo dourado marca a frente. Exclui quem estiver atrás e compara as distâncias entre bases."),
          t("Los trolls están más cerca, pero a tu espalda. A 8 cm, los orcos son el enemigo visible más cercano dentro de 20 cm.","The trolls are closer but behind you. At 8 cm, the orcs are the nearest visible enemy within 20 cm.","Os trolls estão mais perto, mas atrás de ti. A 8 cm, os orcs são o inimigo visível mais próximo num raio de 20 cm.")),
        step(t("Los orcos avanzan. ¿Cómo puedes salvar los cañones por iniciativa?","The orcs advance. How can you save the guns using initiative?","Os orcs avançam. Como podes salvar os canhões por iniciativa?"),
          t("Cargar contra los orcos|Dar una orden y luego evadir|Evadir 8 cm hacia atrás","Charge the orcs|Issue an order, then evade|Evade 8 cm backwards","Carregar contra os orcs|Dar uma ordem e depois evadir|Evadir 8 cm para trás"),
          t("La artillería tiene una restricción de carga. La iniciativa se resuelve antes de las órdenes.","Artillery has a charge restriction. Resolve initiative before orders.","A artilharia tem uma restrição de carga. Resolve a iniciativa antes das ordens."),
          t("La artillería puede evadir por iniciativa. Aquí se aleja en línea recta, termina a 5 cm o más de los enemigos y ya no recibirá órdenes este turno.","Artillery can evade on initiative. Here it moves straight away, ends at least 5 cm from enemies and cannot receive orders this turn.","A artilharia pode evadir por iniciativa. Afasta-se em linha reta, termina a pelo menos 5 cm dos inimigos e já não recebe ordens neste turno."))
      ]},
    orders:{
      title:t("Una sola voz","A single voice","Uma só voz"),
      topic:t("Brigadas y mando","Brigades and command","Brigadas e comando"),
      steps:[
        step(t("Empieza la fase de órdenes. ¿Con quién pueden formar brigada los alabarderos del centro?","Orders begin. Who can form a brigade with the central halberdiers?","Começam as ordens. Quem pode formar brigada com os alabardeiros do centro?"),
          t("El general|Los alabarderos de la derecha|Los ballesteros","The General|The right-hand halberdiers|The crossbowmen","O general|Os alabardeiros da direita|Os besteiros"),
          t("Busca una unidad de tropas en contacto al comienzo de las órdenes.","Find a troop unit already touching them at the start of orders.","Procura uma unidade de tropas em contacto no início das ordens."),
          t("Los ballesteros ya están en contacto. Una brigada reúne de dos a cuatro unidades. El general les da la orden desde fuera.","The crossbowmen are already touching them. A brigade has two to four units. The General commands them from outside.","Os besteiros já estão em contacto. Uma brigada reúne duas a quatro unidades. O general dá a ordem de fora.")),
        step(t("Primera orden del general (9), ronda 1, con Planes de batalla. ¿Qué máximo necesitas en 2D6?","First order from the General (9), round 1, with Battle Plans. What is the highest successful 2D6 roll?","Primeira ordem do general (9), ronda 1, com Planos de batalha. Qual é o máximo em 2D6 para ter sucesso?"),
          "8|9|10",
          t("Mide hasta la unidad más lejana de la brigada. Los orcos están a 16 cm de los ballesteros.","Measure to the farthest unit in the brigade. The orcs are 16 cm from the crossbowmen.","Mede até à unidade mais distante da brigada. Os orcs estão a 16 cm dos besteiros."),
          t("9 + 1 por Planes de batalla − 1 por superar 20 cm de mando − 1 por enemigo cercano = 8. Sale 4 + 3. La brigada avanza 5 cm.","9 + 1 for Battle Plans − 1 for over 20 cm command distance − 1 for enemy proximity = 8. A 4 + 3 succeeds. Advance 5 cm.","9 + 1 pelos Planos de batalha − 1 por exceder 20 cm de comando − 1 pelo inimigo próximo = 8. Sai 4 + 3. A brigada avança 5 cm.")),
        step(t("El general repite la orden a la brigada y vuelve a sacar 7. ¿Qué ocurre?","The General orders the brigade again and rolls another 7. What happens?","O general repete a ordem à brigada e volta a tirar 7. O que acontece?"),
          t("Éxito con 7|Fallo sin movimiento|Fallo con medio movimiento","Success on 7|Failure, no move|Failure, half pace","Sucesso com 7|Falha sem movimento|Falha com meio movimento"),
          t("El bono opcional se gastó. Cuenta además la penalización por repetir la orden.","The optional bonus has been used. Include the repeat order penalty too.","O bónus opcional já foi usado. Conta também a penalização por repetir a ordem."),
          t("9 − 1 por distancia − 1 por proximidad − 1 por repetir = 6. El 7 falla. El medio movimiento solo se contempla al fallar la primera orden.","9 − 1 for distance − 1 for proximity − 1 for repeating = 6. The 7 fails. Half pace is only possible on a failed first order.","9 − 1 pela distância − 1 pela proximidade − 1 pela repetição = 6. O 7 falha. O meio movimento só é possível se falhar a primeira ordem."))
      ]},
    flank:{
      title:t("El costado expuesto","The open flank","O flanco exposto"),
      topic:t("Ángulos y carga","Angles and charges","Ângulos e cargas"),
      steps:[
        step(t("Los orcos miran hacia abajo. ¿Qué borde deben atacar los caballeros azules?","The orcs face down. Which edge must the blue knights attack?","Os orcs estão virados para baixo. Que lado devem atacar os cavaleiros azuis?"),
          t("Frente|Retaguardia|Flanco","Front|Rear|Flank","Frente|Retaguarda|Flanco"),
          t("Las diagonales nacen en las esquinas de la peana enemiga visible más cercana. Mira dónde empieza la mayoría de los caballeros.","The diagonals start at the corners of the nearest visible enemy stand. Where do most knights start?","As diagonais partem dos cantos da base inimiga visível mais próxima. Onde começa a maioria dos cavaleiros?"),
          t("La caballería empieza en la zona lateral. Gira la mesa mentalmente si lo necesitas. El frente del defensor determina las zonas.","The cavalry starts in the side zone. Try rotating the table in your mind. The defender’s facing sets the zones.","A cavalaria começa na zona lateral. Roda mentalmente a mesa se precisares. A orientação do defensor define as zonas.")),
        step(t("La orden ha tenido éxito. Hay 20 cm libres hasta el flanco. ¿Qué haces con los caballeros?","The order succeeded. There are 20 clear cm to the flank. What do the knights do?","A ordem teve sucesso. Há 20 cm livres até ao flanco. O que fazem os cavaleiros?"),
          t("Cargar en el flanco|Girar al frente enemigo por elección|Detenerse a 1 cm","Charge the flank|Choose to turn to the enemy front|Stop 1 cm short","Carregar no flanco|Escolher a frente inimiga|Parar a 1 cm"),
          t("Comprueba visión frontal, espacio para alinear la primera peana y el recorrido de las demás. El paso es 30 cm.","Check forward sight, space to align the first stand and the other stands’ paths. Full pace is 30 cm.","Verifica a visão frontal, o espaço para alinhar a primeira base e o percurso das restantes. O movimento é de 30 cm."),
          t("La primera peana contacta y las demás caben dentro de sus 30 cm. En Pizarra usa Cargas y revisa el trazado antes de pulsar Cargar.","The first stand contacts and the rest fit within 30 cm. In Board, check the routes under Charges before pressing Charge.","A primeira base contacta e as outras ficam dentro dos 30 cm. No tabuleiro, verifica os percursos em Cargas antes de carregar."))
      ]},
    flyers:{
      title:t("Regreso a la cresta","Back to the ridge","Regresso à crista"),
      topic:t("Voladores y órdenes","Flyers and orders","Voadores e ordens"),
      steps:[
        step(t("Las águilas empezaron lejos de su único general, sin combatir. Ya terminó la iniciativa. ¿Qué procede?","The eagles started far from their only General and out of combat. Initiative is over. What can they do?","As águias começaram longe do único general e fora de combate. A iniciativa terminou. O que podem fazer?"),
          t("Evadir|Intentar el regreso|Pedir una orden a distancia ilimitada","Evade|Try to home back|Request an order at unlimited range","Evadir|Tentar o regresso|Pedir uma ordem a alcance ilimitado"),
          t("Los voladores tienen un alcance especial de mando de 20 cm. Hay un paso entre iniciativa y órdenes.","Flyers have a special command range of 20 cm. There is a step between initiative and orders.","Os voadores têm um alcance especial de comando de 20 cm. Há um passo entre iniciativa e ordens."),
          t("Al empezar a más de 20 cm de todos los personajes aliados, pueden regresar antes de las órdenes. El dado de ejemplo muestra un 2.","Starting more than 20 cm from all friendly characters allows them to home back before orders. The example die shows 2.","Começaram a mais de 20 cm de todas as personagens aliadas e podem regressar antes das ordens. O dado de exemplo mostra 2.")),
        step(t("El camino está libre. Si decides regresar con ese 2, elige el punto de llegada.","The path is clear. If you home back on that 2, choose the landing point.","O caminho está livre. Se regressares com esse 2, escolhe o ponto de chegada."),
          "20 cm|10 cm|40 cm",
          t("Multiplica el resultado del dado por 10 cm en dirección al personaje.","Multiply the die by 10 cm towards the character.","Multiplica o dado por 10 cm na direção da personagem."),
          t("El regreso recorre 20 cm sin cambiar la orientación. Las águilas quedan a menos de 20 cm del general.","They fly 20 cm without changing facing. The eagles end up within 20 cm of the General.","Voam 20 cm sem mudar a orientação. As águias ficam a menos de 20 cm do general.")),
        step(t("Las águilas no están confundidas. ¿Qué pueden hacer ahora?","The eagles are not confused. What can they do now?","As águias não estão confusas. O que podem fazer agora?"),
          t("Repetir el regreso|Solo esperar|Recibir una orden","Home back again|Only wait|Receive an order","Repetir o regresso|Apenas esperar|Receber uma ordem"),
          t("Vuelve a medir la distancia de mando tras aterrizar.","Measure command distance again after landing.","Mede novamente a distância de comando após a aterragem."),
          t("Pueden recibir una orden en esta misma fase. Un regreso y una carga por iniciativa tienen consecuencias distintas.","They may receive an order this phase. Homing back and charging on initiative have different consequences.","Podem receber uma ordem nesta fase. O regresso e a carga por iniciativa têm consequências diferentes."))
      ]},
    shooting:{
      title:t("La colina bajo fuego","The hill under fire","A colina sob fogo"),
      topic:t("Disparo, retroceso y confusión","Shooting, drive backs and confusion","Disparo, recuo e confusão"),
      steps:[
        step(t("Los ballesteros ven a ambos enemigos. Los orcos están defendidos y los goblins al descubierto. ¿A quién disparan?","The crossbowmen see both enemies. The orcs are defended and the goblins are in the open. Who must they shoot at?","Os besteiros veem ambos os inimigos. Os orcs estão defendidos e os goblins em campo aberto. Em quem disparam?"),
          t("Orcos|Goblins","Orcs|Goblins","Orcs|Goblins"),
          t("Compara la distancia al enemigo visible antes de mirar qué tirada necesitas para impactar.","Compare the distance to each visible enemy before looking at the hit roll.","Compara as distâncias aos inimigos visíveis antes de veres o resultado necessário para acertar."),
          t("Los orcos son el blanco visible más cercano. Las tres peanas tienen tiro. Al estar defendidos, necesitas 5+ para impactar.","The orcs are the nearest visible target. All three stands can fire. The defended orcs are hit on 5+.","Os orcs são o alvo visível mais próximo. As três bases podem disparar. É preciso 5+ para atingir os orcs defendidos.")),
        step(t("Quedan dos impactos sin salvar sobre los orcos defendidos. ¿Cuántos dados de retroceso tiras?","Two unsaved hits remain on the defended orcs. How many drive back dice do you roll?","Os orcs defendidos sofrem dois impactos não salvos. Quantos dados de recuo lanças?"),
          "2D6|0|1D6",
          t("Una posición defendida permite ignorar el primer impacto al calcular el retroceso.","A defended position lets you ignore the first hit when working out drive backs.","Uma posição defendida permite ignorar o primeiro impacto ao calcular o recuo."),
          t("Tira 1D6. Esta reducción solo afecta al retroceso. En una posición fortificada se ignorarían dos impactos para ese cálculo.","Roll 1D6. This reduction applies only to drive backs. A fortified position ignores two hits for this calculation.","Lança 1D6. A redução aplica-se só ao recuo. Numa posição fortificada seriam ignorados dois impactos neste cálculo.")),
        step(t("Sale un 6 y el camino está libre. ¿Qué les ocurre a los orcos?","You roll a 6 and the way is clear. What happens to the orcs?","Sai um 6 e o caminho está livre. O que acontece aos orcs?"),
          t("Se desbandan|Retroceden 6 cm y se confunden|Pierden otra peana","They rout|They fall back 6 cm and become confused|They lose another stand","Debandam|Recuam 6 cm e ficam confusos|Perdem outra base"),
          t("Un 6 causa confusión. Compara los centímetros totales con el paso completo de 20 cm.","A 6 causes confusion. Compare the total distance with full pace of 20 cm.","Um 6 causa confusão. Compara a distância total com o movimento completo de 20 cm."),
          t("Retroceden en bloque. El 6 causa confusión, que impedirá su movimiento normal en el próximo mando. Para desbandarse por distancia tendrían que superar 20 cm.","They move back as one body. The 6 causes confusion, preventing normal movement next command phase. Routing by distance requires more than 20 cm.","Recuam em bloco. O 6 causa confusão e impede o movimento normal na próxima fase de comando. Para debandar por distância teriam de exceder 20 cm."))
      ]},
    magic:{
      title:t("Entre dos fuegos","Between two fires","Entre dois fogos"),
      topic:t("Magia y fuego amigo","Magic and friendly fire","Magia e fogo amigo"),
      steps:[
        step(t("Traza una Bola de fuego de 30 cm desde el hechicero azul. Alcanza a dos enemigos sin atravesar a tus tropas.","Aim a 30 cm Ball of Flame from the blue Wizard. Hit two enemy units without crossing friendly troops.","Traça uma Bola de fogo de 30 cm a partir do feiticeiro azul. Atinge dois inimigos sem atravessar as tuas tropas."),
          t("Izquierda|Centro|Derecha","Left|Centre|Right","Esquerda|Centro|Direita"),
          t("Sigue cada línea hasta el final. El rayo atraviesa unidades de ambos bandos.","Follow each line all the way. The beam passes through units of both sides.","Segue cada linha até ao fim. O raio atravessa unidades de ambos os lados."),
          t("La derecha cruza a los orcos y a los goblins. La izquierda alcanzaría también a tus alabarderos. El rayo continúa tras el primer blanco.","The right line crosses orcs and goblins. The left would hit your halberdiers too. The beam continues beyond its first target.","A direita atravessa orcs e goblins. A esquerda atingiria também os teus alabardeiros. O raio continua além do primeiro alvo.")),
        step(t("El hechizo necesita 5+. Sacas 5 sin modificadores y nadie lo disipa. ¿Cómo resuelves los ataques?","The spell needs 5+. You roll an unmodified 5 and nobody dispels it. How do you resolve the attacks?","O feitiço requer 5+. Tiras 5 sem modificadores e ninguém o dissipa. Como resolves os ataques?"),
          t("3 por unidad, con armadura|3 en total, repartidos|Solo sobre el primer blanco","3 per unit, with armour|3 in total, shared|First target only","3 por unidade, com armadura|3 no total, repartidos|Só contra o primeiro alvo"),
          t("Distingue la tirada para lanzar el hechizo de las tiradas para impactar.","Distinguish the casting roll from the rolls to hit.","Distingue o lançamento do feitiço das jogadas para atingir."),
          t("El 5 permite lanzarlo. Cada unidad atravesada recibe tres ataques de disparo. Resuelve impactos y armadura por separado para cada blanco.","The 5 casts the spell. Each unit crossed takes three shooting attacks. Resolve hits and armour separately for each target.","O 5 lança o feitiço. Cada unidade atravessada sofre três ataques de disparo. Resolve os impactos e a armadura em separado para cada alvo."))
      ]},
    support:{
      title:t("La segunda línea","The second line","A segunda linha"),
      topic:t("Apoyos y retirada","Support and retreat","Apoios e retirada"),
      steps:[
        step(t("Prepara el asalto antes de resolverlo. Coloca a los alabarderos de reserva para apoyar a las tres peanas de delante.","Prepare the position before resolving combat. Place the reserve halberdiers to support all three front stands.","Prepara a posição antes de resolver o combate. Coloca os alabardeiros de reserva para apoiar as três bases da frente."),
          t("Detrás, mirando al sur|Pegados detrás, mirando al norte|Detrás, dejando 2 cm de hueco","Behind, facing south|Touching behind, facing north|Behind, leaving a 2 cm gap","Atrás, virados a sul|Encostados atrás, virados a norte|Atrás, com 2 cm de intervalo"),
          t("Tu primera línea mira al norte. Alinea cada peana de apoyo con una que combate por su frente.","Your front line faces north. Align each supporting stand with one fighting to its front.","A tua primeira linha está virada a norte. Alinha cada base de apoio com uma que combate pela frente."),
          t("Hay tres apoyos. La infantería de atrás está alineada, mira en la misma dirección, no toca enemigos y no está confundida.","There are three supports. The rear infantry is aligned, faces the same way, touches no enemy and is not confused.","Há três apoios. A infantaria de trás está alinhada, virada na mesma direção, sem tocar em inimigos e sem confusão.")),
        step(t("Tras las salvaciones, Azul causa dos impactos y Rojo tres. Rojo tiene una unidad y ningún apoyo. ¿Qué resultado se aplica?","After saves, Blue inflicts two hits and Red three. Red has one unit and no supports. What is the result?","Após as salvaguardas, Azul causa dois impactos e Vermelho três. Vermelho tem uma unidade sem apoios. Qual é o resultado?"),
          t("Azul retrocede 1 cm|Empate a tres|Rojo se retira 2 cm","Blue retreats 1 cm|Draw at three|Red retreats 2 cm","Azul recua 1 cm|Empate a três|Vermelho recua 2 cm"),
          t("Suma un punto por cada peana que apoya al resultado de combate de Azul.","Add one point to Blue’s combat result for each supporting stand.","Soma um ponto ao resultado de combate de Azul por cada base de apoio."),
          t("Azul gana 5 a 3. Cuenta los tres apoyos antes de retirar una peana de alabarderos por los tres impactos. Los apoyos no causan heridas. La única unidad roja retrocede 2 cm.","Blue wins 5 to 3. Count all three supports before removing one halberdier stand for the three hits. Support causes no wounds. Red’s only unit retreats 2 cm.","Azul vence por 5 a 3. Conta os três apoios antes de retirar uma base de alabardeiros pelos três impactos. Os apoios não causam feridas. A única unidade vermelha recua 2 cm."))
      ]},
    break:{
      title:t("La última bandera","The last standard","O último estandarte"),
      topic:t("Bajas y punto de ruptura","Casualties and break point","Baixas e ponto de rutura"),
      steps:[
        step(t("Azul empieza con cinco unidades de infantería y un general. ¿Cuál es su punto de ruptura?","Blue starts with five infantry units and one General. What is the break point?","Azul começa com cinco unidades de infantaria e um general. Qual é o ponto de rutura?"),
          "3|2|4",
          t("Excluye a los personajes y redondea la mitad de las unidades hacia arriba.","Exclude characters and round half the number of units up.","Exclui as personagens e arredonda metade das unidades para cima."),
          t("La mitad de cinco se redondea a tres. El umbral queda fijado al inicio. Avanzamos al final de la batalla para contar las bajas.","Half of five rounds up to three. The threshold is fixed at the start. Jump to the end of the battle to count losses.","Metade de cinco arredonda para três. O limite fica definido no início. Avançamos até ao fim da batalha para contar as baixas.")),
        step(t("Una unidad fue destruida. Las dos de los extremos pasaron de tres peanas a una. ¿Cuánto suma la pérdida para ruptura?","One unit was destroyed. Both outer units went from three stands to one. How much counts towards breaking?","Uma unidade foi destruída. As duas dos extremos passaram de três bases para uma. Quanto conta para a rutura?"),
          "1|3|2",
          t("Una unidad que empezó con tres peanas y conserva una cuenta como media pérdida.","A unit reduced from three stands to one counts as half a loss.","Uma unidade reduzida de três bases para uma conta como meia perda."),
          t("1 + ½ + ½ = 2. Falta una unidad equivalente para llegar al umbral de tres.","1 + ½ + ½ = 2. One more unit equivalent reaches the threshold of three.","1 + ½ + ½ = 2. Falta o equivalente a uma unidade para atingir o limite de três.")),
        step(t("¿Qué pérdida adicional basta por sí sola para que Azul se retire?","Which additional loss alone forces Blue to withdraw?","Que perda adicional basta para obrigar Azul a retirar-se?"),
          t("La última peana del extremo|Una unidad intacta completa|Una peana de una unidad intacta","The last stand on the edge|An entire intact unit|One stand from an intact unit","A última base do extremo|Uma unidade intacta inteira|Uma base de uma unidade intacta"),
          t("Las dos unidades de los extremos ya han aportado media pérdida cada una.","Both outer units have already contributed half a loss each.","As duas unidades dos extremos já contribuíram com meia perda cada uma."),
          t("Destruir una unidad intacta lleva el marcador a 3 de 3. El ejército se retira. Después se comparan los puntos de victoria para resolver el resultado.","Destroying an intact unit brings losses to 3 of 3. The army withdraws. Compare victory points to determine the result.","Destruir uma unidade intacta leva o marcador a 3 de 3. O exército retira-se. Compara os pontos de vitória para determinar o resultado."))
      ]}
  };
}
if(typeof module!=="undefined")module.exports=missionText;
