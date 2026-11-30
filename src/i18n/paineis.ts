import type { Traducoes } from './tipos';

/** Painel do ateliê, camadas, tela, IA e Tutor Rabi. */
export const paineis: Traducoes = {
  // Camadas
  'Clique: pintar na máscara. Shift+clique: ligar ou desligar.': [
    'Click: paint on the mask. Shift+click: turn it on or off.',
    'Clic: pintar en la máscara. Mayús+clic: activarla o desactivarla.',
  ],
  'Máscara de recorte': ['Clipping mask', 'Máscara de recorte'],
  'Pinta só onde já existe pixel (ótimo para colorir desenhos)': [
    'Paints only where pixels already exist (great for coloring drawings)',
    'Pinta solo donde ya hay píxeles (ideal para colorear dibujos)',
  ],
  'Travar transparência': ['Lock transparency', 'Bloquear transparencia'],
  'Só aparece dentro dos pixels da camada de baixo': [
    'Shows only inside the pixels of the layer below',
    'Solo aparece dentro de los píxeles de la capa inferior',
  ],
  'Recortar pela de baixo': ['Clip to layer below', 'Recortar con la inferior'],
  'Cada forma confirmada entra numa camada própria': [
    'Each confirmed shape goes on its own layer',
    'Cada forma confirmada va en su propia capa',
  ],
  'Formas em nova camada': ['Shapes on new layer', 'Formas en capa nueva'],
  'Alinhar ao papel': ['Align to paper', 'Alinear al papel'],
  'Escolha…': ['Choose…', 'Elige…'],
  'À esquerda': ['Left', 'A la izquierda'],
  'Ao centro (horizontal)': ['Center (horizontal)', 'Al centro (horizontal)'],
  'À direita': ['Right', 'A la derecha'],
  'Ao topo': ['Top', 'Arriba'],
  'Ao meio (vertical)': ['Middle (vertical)', 'Al medio (vertical)'],
  'À base': ['Bottom', 'Abajo'],
  'Várias camadas': ['Multiple layers', 'Varias capas'],
  'Espaços iguais na horizontal (as das pontas ficam paradas)': [
    'Equal horizontal spacing (the outer ones stay put)',
    'Espacios iguales en horizontal (las de los extremos no se mueven)',
  ],
  'Espaços iguais na vertical (as das pontas ficam paradas)': [
    'Equal vertical spacing (the outer ones stay put)',
    'Espacios iguales en vertical (las de los extremos no se mueven)',
  ],
  'Ações de camada': ['Layer actions', 'Acciones de capa'],
  'Editar ajuste': ['Edit adjustment', 'Editar ajuste'],
  'Excluir máscara': ['Delete mask', 'Eliminar máscara'],
  'Editar ASCII': ['Edit ASCII', 'Editar ASCII'],
  'Nova camada (Ctrl+Shift+N)': ['New layer (Ctrl+Shift+N)', 'Capa nueva (Ctrl+Mayús+N)'],
  'Põe a camada ativa num grupo novo (Ctrl+G). Arraste outras camadas para dentro.': [
    'Puts the active layer in a new group (Ctrl+G). Drag other layers into it.',
    'Pone la capa activa en un grupo nuevo (Ctrl+G). Arrastra otras capas dentro.',
  ],
  'Duplicar camada (Ctrl+J)': ['Duplicate layer (Ctrl+J)', 'Duplicar capa (Ctrl+J)'],
  'Adicionar máscara (com uma seleção, só a área selecionada fica visível)': [
    'Add mask (with a selection, only the selected area stays visible)',
    'Añadir máscara (con una selección, solo el área seleccionada queda visible)',
  ],
  Máscara: ['Mask', 'Máscara'],
  'Mesclar com a camada de baixo (Ctrl+Shift+M)': [
    'Merge with layer below (Ctrl+Shift+M)',
    'Combinar con la capa inferior (Ctrl+Mayús+M)',
  ],
  'Excluir camada': ['Delete layer', 'Eliminar capa'],
  'Efeitos e máscara': ['Effects and mask', 'Efectos y máscara'],
  'Contorno branco e sombra suave, como um adesivo recortado': [
    'White outline and soft shadow, like a cut-out sticker',
    'Contorno blanco y sombra suave, como una pegatina recortada',
  ],
  'Cor do contorno': ['Outline color', 'Color del contorno'],
  'Espessura do contorno': ['Outline thickness', 'Grosor del contorno'],
  'Posição do contorno': ['Outline position', 'Posición del contorno'],
  'Cor da sombra': ['Shadow color', 'Color de la sombra'],
  'Distância da sombra': ['Shadow distance', 'Distancia de la sombra'],
  Distância: ['Distance', 'Distancia'],
  'Desfoque da sombra': ['Shadow blur', 'Desenfoque de la sombra'],
  'Junta a máscara aos pixels da camada': [
    'Merges the mask into the layer pixels',
    'Une la máscara a los píxeles de la capa',
  ],
  'Aplicar máscara': ['Apply mask', 'Aplicar máscara'],
  'Desagrupar (as camadas continuam no lugar)': [
    'Ungroup (layers stay in place)',
    'Desagrupar (las capas se quedan en su lugar)',
  ],
  Opacidade: ['Opacity', 'Opacidad'],
  Agrupar: ['Group', 'Agrupar'],
  Transformar: ['Transform', 'Transformar'],
  Mesclar: ['Merge', 'Combinar'],
  Fora: ['Outside', 'Fuera'],
  Dentro: ['Inside', 'Dentro'],
  Sombra: ['Shadow', 'Sombra'],

  // Painel do ateliê
  'Painel do ateliê: traço, camadas e histórico': [
    'Studio panel: stroke, layers and history',
    'Panel del taller: trazo, capas e historial',
  ],
  'Meu ateliê': ['My studio', 'Mi taller'],
  'Fechar painel do ateliê': ['Close studio panel', 'Cerrar el panel del taller'],
  'Fechar painel': ['Close panel', 'Cerrar panel'],
  'Seu traço': ['Your stroke', 'Tu trazo'],
  'Prévia do traço': ['Stroke preview', 'Vista previa del trazo'],
  'Ajustar espessura': ['Adjust thickness', 'Ajustar grosor'],
  'Estabilizador de traço': ['Stroke stabilizer', 'Estabilizador de trazo'],
  'Segura o tremor da mão: o pincel segue o ponteiro como se puxado por uma corda (Alt+[ / Alt+])':
    [
      'Steadies hand tremor: the brush follows the pointer as if pulled by a string (Alt+[ / Alt+])',
      'Reduce el temblor de la mano: el pincel sigue al puntero como si tirara de una cuerda (Alt+[ / Alt+])',
    ],
  'Estabilizar traço': ['Stabilize stroke', 'Estabilizar trazo'],
  'Amortece ainda mais cada passo do pincel (curvas mais redondas)': [
    'Softens each brush step even more (rounder curves)',
    'Amortigua aún más cada paso del pincel (curvas más redondas)',
  ],
  'Suavizar traço': ['Smooth stroke', 'Suavizar trazo'],
  'Terminar onde a mão parou': ['End where the hand stopped', 'Terminar donde se detuvo la mano'],
  'Pressão dos pincéis': ['Brush pressure', 'Presión de los pinceles'],
  'Como a força da caneta vira espessura e opacidade dos pincéis': [
    'How pen force turns into brush thickness and opacity',
    'Cómo la fuerza del lápiz se convierte en grosor y opacidad de los pinceles',
  ],
  'Curva de pressão da caneta': ['Pen pressure curve', 'Curva de presión del lápiz'],
  'Suave (toque leve já pinta)': [
    'Soft (a light touch already paints)',
    'Suave (un toque ligero ya pinta)',
  ],
  'Firme (aperte para engrossar)': [
    'Firm (press harder to thicken)',
    'Firme (presiona para engrosar)',
  ],
  'No mouse e no toque: rápido afina, devagar engrossa': [
    'With mouse and touch: fast thins, slow thickens',
    'Con ratón y toque: rápido afina, lento engrosa',
  ],
  'Simular pressão pela velocidade': [
    'Simulate pressure from speed',
    'Simular presión con la velocidad',
  ],
  'Pontas finas no começo e no fim de cada pincelada': [
    'Thin tips at the start and end of each stroke',
    'Puntas finas al inicio y al final de cada pincelada',
  ],
  'Afinar pontas': ['Taper tips', 'Afinar puntas'],
  'Termine um traço de lápis ou pincel e segure parado: ele vira linha, círculo, retângulo, triângulo, seta ou polígono':
    [
      'Finish a pencil or brush stroke and hold still: it becomes a line, circle, rectangle, triangle, arrow or polygon',
      'Termina un trazo de lápiz o pincel y mantente quieto: se convierte en línea, círculo, rectángulo, triángulo, flecha o polígono',
    ],
  'Formas inteligentes (segure no fim)': [
    'Smart shapes (hold at the end)',
    'Formas inteligentes (mantén al final)',
  ],
  'Quanto tempo segurar parado no fim do traço': [
    'How long to hold still at the end of the stroke',
    'Cuánto tiempo mantenerse quieto al final del trazo',
  ],
  'Tempo para virar forma': ['Time to become a shape', 'Tiempo para convertirse en forma'],
  'Cor principal': ['Main color', 'Color principal'],
  'Trocar cores': ['Swap colors', 'Intercambiar colores'],
  'Trocar cor principal e secundária': [
    'Swap main and secondary color',
    'Intercambiar color principal y secundario',
  ],
  Histórico: ['History', 'Historial'],
  'Papel em branco': ['Blank paper', 'Papel en blanco'],
  'Começa com um rabisco.': ['It starts with a doodle.', 'Empieza con un garabato.'],
  'Não precisa ficar perfeito.': ['It does not have to be perfect.', 'No tiene que ser perfecto.'],
  'Só precisa ser seu.': ['It just has to be yours.', 'Solo tiene que ser tuyo.'],
  'Conheça os atalhos': ['See the shortcuts', 'Conoce los atajos'],
  'Seu desenho fica com você.': ['Your drawing stays with you.', 'Tu dibujo se queda contigo.'],
  Fino: ['Thin', 'Fino'],
  Grosso: ['Thick', 'Grueso'],
  Estabilizar: ['Stabilize', 'Estabilizar'],
  desligado: ['off', 'desactivado'],
  não: ['no', 'no'],
  Suavizar: ['Smooth', 'Suavizar'],
  Caneta: ['Pen', 'Lápiz'],
  Esperar: ['Wait', 'Esperar'],
  Desfazer: ['Undo', 'Deshacer'],
  Refazer: ['Redo', 'Rehacer'],

  // Tela, guias e miniatura
  'Redimensionar papel pela direita': [
    'Resize paper from the right',
    'Redimensionar el papel por la derecha',
  ],
  'Redimensionar papel pela base': [
    'Resize paper from the bottom',
    'Redimensionar el papel por abajo',
  ],
  'Redimensionar papel pelo canto': [
    'Resize paper from the corner',
    'Redimensionar el papel por la esquina',
  ],
  '{rotulo}. Arraste ou use as setas. Shift mantém a proporção.': [
    '{rotulo}. Drag or use the arrow keys. Shift keeps the proportions.',
    '{rotulo}. Arrastra o usa las flechas. Mayús mantiene la proporción.',
  ],
  'Recuperando…': ['Recovering…', 'Recuperando…'],
  'Salvo neste dispositivo': ['Saved on this device', 'Guardado en este dispositivo'],
  'Salve uma cópia em PNG': ['Save a PNG copy', 'Guarda una copia en PNG'],
  'Um pequeno espaço para grandes ideias.': [
    'A small space for big ideas.',
    'Un pequeño espacio para grandes ideas.',
  ],
  'Enter confirma · Esc descarta': [
    'Enter confirms · Esc discards',
    'Intro confirma · Esc descarta',
  ],
  'Arraste a guia; para fora do papel, ela some': [
    'Drag the guide; off the paper, it disappears',
    'Arrastra la guía; fuera del papel, desaparece',
  ],
  'Arraste para mover a régua': ['Drag to move the ruler', 'Arrastra para mover la regla'],
  'Arraste a ponta para girar ou esticar a régua (Shift: de 15 em 15°)': [
    'Drag the tip to rotate or stretch the ruler (Shift: 15° steps)',
    'Arrastra la punta para girar o estirar la regla (Mayús: de 15 en 15°)',
  ],
  'Centro da simetria: arraste para mudar (Shift prende no meio do papel)': [
    'Symmetry center: drag to change (Shift snaps to the middle of the paper)',
    'Centro de simetría: arrastra para cambiarlo (Mayús lo fija en el medio del papel)',
  ],
  'Miniatura do desenho': ['Drawing thumbnail', 'Miniatura del dibujo'],
  'Fechar miniatura': ['Close thumbnail', 'Cerrar miniatura'],
  'Navegar pela miniatura do desenho': [
    'Navigate with the drawing thumbnail',
    'Navegar con la miniatura del dibujo',
  ],
  'Arraste ou use as setas para navegar': [
    'Drag or use the arrow keys to navigate',
    'Arrastra o usa las flechas para navegar',
  ],
  'Mover caixa de texto': ['Move text box', 'Mover cuadro de texto'],
  'Arraste para mover a caixa de texto': [
    'Drag to move the text box',
    'Arrastra para mover el cuadro de texto',
  ],
  'Texto no desenho': ['Text in the drawing', 'Texto en el dibujo'],
  'Digite aqui': ['Type here', 'Escribe aquí'],
  Zoom: ['Zoom', 'Zoom'],
  Fechar: ['Close', 'Cerrar'],

  // Imagem com IA
  'Não foi possível conectar à NVIDIA. Confira a conexão.': [
    'Could not connect to NVIDIA. Check the connection.',
    'No se pudo conectar con NVIDIA. Revisa la conexión.',
  ],
  'Não foi possível conectar ao AI Horde. Confira a conexão.': [
    'Could not connect to AI Horde. Check the connection.',
    'No se pudo conectar con AI Horde. Revisa la conexión.',
  ],
  'A NVIDIA demorou para responder. Tente novamente.': [
    'NVIDIA took too long to respond. Try again.',
    'NVIDIA tardó en responder. Inténtalo de nuevo.',
  ],
  'O AI Horde demorou para responder. Tente de novo quando a conexão estiver estável.': [
    'AI Horde took too long to respond. Try again when the connection is stable.',
    'AI Horde tardó en responder. Inténtalo de nuevo cuando la conexión sea estable.',
  ],
  'Não foi possível concluir o pedido.': [
    'Could not complete the request.',
    'No se pudo completar la solicitud.',
  ],
  'Pedido cancelado.': ['Request canceled.', 'Solicitud cancelada.'],
  'Acompanhamento encerrado. O AI Horde pode continuar processando o pedido.': [
    'Tracking stopped. AI Horde may keep processing the request.',
    'Seguimiento detenido. AI Horde puede seguir procesando la solicitud.',
  ],
  'Acompanhamento encerrado. A NVIDIA pode continuar processando o pedido.': [
    'Tracking stopped. NVIDIA may keep processing the request.',
    'Seguimiento detenido. NVIDIA puede seguir procesando la solicitud.',
  ],
  'Gerar do texto': ['Generate from text', 'Generar a partir del texto'],
  'Transformar desenho': ['Transform drawing', 'Transformar dibujo'],
  'Tamanho da imagem': ['Image size', 'Tamaño de la imagen'],
  'Quadrado · 512 × 512': ['Square · 512 × 512', 'Cuadrado · 512 × 512'],
  'Paisagem · 512 × 384': ['Landscape · 512 × 384', 'Horizontal · 512 × 384'],
  'Retrato · 384 × 512': ['Portrait · 384 × 512', 'Vertical · 384 × 512'],
  'Quadrado · 1.024 × 1.024 px (1:1)': [
    'Square · 1,024 × 1,024 px (1:1)',
    'Cuadrado · 1024 × 1024 px (1:1)',
  ],
  Descrição: ['Description', 'Descripción'],
  Estilo: ['Style', 'Estilo'],
  Provedor: ['Provider', 'Proveedor'],
  Modelo: ['Model', 'Modelo'],
  'Força da transformação': ['Transformation strength', 'Intensidad de la transformación'],
  'Semente (opcional)': ['Seed (optional)', 'Semilla (opcional)'],
  'O estilo acrescenta instruções à descrição enviada. Em Livre, vale só o que você escreveu.': [
    'The style adds instructions to the description sent. With Free, only what you wrote is used.',
    'El estilo añade instrucciones a la descripción enviada. En Libre, solo vale lo que escribiste.',
  ],
  'Remover chave': ['Remove key', 'Quitar clave'],
  'Configurar AI Horde': ['Set up AI Horde', 'Configurar AI Horde'],
  'Chave de API (opcional)': ['API key (optional)', 'Clave de API (opcional)'],
  'Guardar a chave neste navegador': [
    'Save the key in this browser',
    'Guardar la clave en este navegador',
  ],
  'Testar chave': ['Test key', 'Probar clave'],
  'Obter uma chave no AI Horde': ['Get a key at AI Horde', 'Obtener una clave en AI Horde'],
  'Envia a descrição e uma cópia da seleção ou do papel visível ao AI Horde.': [
    'Sends the description and a copy of the selection or visible paper to AI Horde.',
    'Envía la descripción y una copia de la selección o del papel visible a AI Horde.',
  ],
  'Envia a descrição e as opções ao AI Horde.': [
    'Sends the description and options to AI Horde.',
    'Envía la descripción y las opciones a AI Horde.',
  ],
  'O serviço usa computadores voluntários.': [
    'The service uses volunteer computers.',
    'El servicio usa computadoras voluntarias.',
  ],
  'Termos do AI Horde': ['AI Horde terms', 'Términos de AI Horde'],
  'Posição aproximada {posicao}.': [
    'Approximate position {posicao}.',
    'Posición aproximada {posicao}.',
  ],
  'Estimativa de {segundos} segundos.': [
    'Estimated {segundos} seconds.',
    'Estimación de {segundos} segundos.',
  ],
  'Aguardando um computador compatível.': [
    'Waiting for a compatible computer.',
    'Esperando una computadora compatible.',
  ],
  'Prévia do resultado da NVIDIA': [
    'NVIDIA result preview',
    'Vista previa del resultado de NVIDIA',
  ],
  'Prévia do resultado do AI Horde': [
    'AI Horde result preview',
    'Vista previa del resultado de AI Horde',
  ],
  'Continuar desenhando': ['Keep drawing', 'Seguir dibujando'],
  'Descartar imagem': ['Discard image', 'Descartar imagen'],
  'Inserir em nova camada': ['Insert on new layer', 'Insertar en capa nueva'],
  'Cancelar pedido': ['Cancel request', 'Cancelar solicitud'],
  'Enviar à NVIDIA': ['Send to NVIDIA', 'Enviar a NVIDIA'],
  'Enviar ao AI Horde': ['Send to AI Horde', 'Enviar a AI Horde'],
  'Enviando ao AI Horde…': ['Sending to AI Horde…', 'Enviando a AI Horde…'],
  'Na fila do AI Horde…': ['In the AI Horde queue…', 'En la cola de AI Horde…'],
  'Gerando a imagem…': ['Generating the image…', 'Generando la imagen…'],
  'Recebendo a imagem…': ['Receiving the image…', 'Recibiendo la imagen…'],
  'Preparando o pedido…': ['Preparing the request…', 'Preparando la solicitud…'],
  'Cancelando o pedido…': ['Canceling the request…', 'Cancelando la solicitud…'],
  'Gerando a imagem na NVIDIA…': [
    'Generating the image on NVIDIA…',
    'Generando la imagen en NVIDIA…',
  ],
  'Este navegador não conseguiu preparar uma imagem WebP para o AI Horde.': [
    'This browser could not prepare a WebP image for AI Horde.',
    'Este navegador no pudo preparar una imagen WebP para AI Horde.',
  ],
  'Não foi possível preparar a imagem de referência.': [
    'Could not prepare the reference image.',
    'No se pudo preparar la imagen de referencia.',
  ],
  'Não foi possível preparar o papel ou a seleção.': [
    'Could not prepare the paper or the selection.',
    'No se pudo preparar el papel o la selección.',
  ],
  'O desenho mudou desde o envio. A imagem do pedido ficou fora dele.': [
    'The drawing changed since it was sent. The requested image was left out of it.',
    'El dibujo cambió desde el envío. La imagen de la solicitud quedó fuera.',
  ],
  'Imagem pronta para inserir.': ['Image ready to insert.', 'Imagen lista para insertar.'],
  'A imagem está pronta. Abra a aba IA para inserir.': [
    'The image is ready. Open the AI tab to insert it.',
    'La imagen está lista. Abre la pestaña IA para insertarla.',
  ],
  'Termine a edição atual e tente inserir a imagem de novo.': [
    'Finish the current edit and try inserting the image again.',
    'Termina la edición actual e intenta insertar la imagen de nuevo.',
  ],
  'Imagem adicionada em uma nova camada.': [
    'Image added on a new layer.',
    'Imagen añadida en una capa nueva.',
  ],
  'Imagem descartada.': ['Image discarded.', 'Imagen descartada.'],
  Ilustração: ['Illustration', 'Ilustración'],
  'Desenho a lápis': ['Pencil drawing', 'Dibujo a lápiz'],
  'Livre (texto original)': ['Free (original text)', 'Libre (texto original)'],
  'Escreva uma descrição para a imagem.': [
    'Write a description for the image.',
    'Escribe una descripción para la imagen.',
  ],
  'O AI Horde não concluiu a imagem.': [
    'AI Horde did not finish the image.',
    'AI Horde no terminó la imagen.',
  ],
  'O pedido alcançou o limite de 30 minutos de espera.': [
    'The request reached the 30-minute wait limit.',
    'La solicitud alcanzó el límite de 30 minutos de espera.',
  ],
  'O AI Horde atingiu o limite de pedidos. Aguarde e tente novamente.': [
    'AI Horde reached its request limit. Wait and try again.',
    'AI Horde alcanzó el límite de solicitudes. Espera e inténtalo de nuevo.',
  ],
  'O AI Horde não permitiu este pedido.': [
    'AI Horde did not allow this request.',
    'AI Horde no permitió esta solicitud.',
  ],
  'O pedido não está mais disponível no AI Horde.': [
    'The request is no longer available on AI Horde.',
    'La solicitud ya no está disponible en AI Horde.',
  ],
  'O AI Horde está indisponível no momento. Tente novamente mais tarde.': [
    'AI Horde is unavailable right now. Try again later.',
    'AI Horde no está disponible en este momento. Inténtalo más tarde.',
  ],
  'O AI Horde recusou o pedido. Confira o texto, as dimensões e a imagem de referência.': [
    'AI Horde rejected the request. Check the text, the dimensions and the reference image.',
    'AI Horde rechazó la solicitud. Revisa el texto, las dimensiones y la imagen de referencia.',
  ],
  'Use dimensões entre 64 e 3.072 pixels, em múltiplos de 64.': [
    'Use dimensions between 64 and 3,072 pixels, in multiples of 64.',
    'Usa dimensiones entre 64 y 3072 píxeles, en múltiplos de 64.',
  ],
  'Use uma referência WebP de até 5 MiB e uma intensidade entre 1 e 100%.': [
    'Use a WebP reference up to 5 MiB and a strength between 1 and 100%.',
    'Usa una referencia WebP de hasta 5 MiB y una intensidad entre 1 y 100%.',
  ],
  'Não foi possível conectar ao AI Horde. Confira a conexão e tente novamente.': [
    'Could not connect to AI Horde. Check the connection and try again.',
    'No se pudo conectar con AI Horde. Revisa la conexión e inténtalo de nuevo.',
  ],
  'O AI Horde retornou um identificador inválido.': [
    'AI Horde returned an invalid identifier.',
    'AI Horde devolvió un identificador no válido.',
  ],
  'O AI Horde não retornou o identificador do pedido.': [
    'AI Horde did not return the request identifier.',
    'AI Horde no devolvió el identificador de la solicitud.',
  ],
  'O AI Horde retornou um progresso inválido.': [
    'AI Horde returned invalid progress.',
    'AI Horde devolvió un progreso no válido.',
  ],
  'O AI Horde não conseguiu finalizar este pedido.': [
    'AI Horde could not finish this request.',
    'AI Horde no pudo terminar esta solicitud.',
  ],
  'O AI Horde bloqueou o resultado desta geração.': [
    'AI Horde blocked the result of this generation.',
    'AI Horde bloqueó el resultado de esta generación.',
  ],
  'O AI Horde não retornou uma imagem WebP válida.': [
    'AI Horde did not return a valid WebP image.',
    'AI Horde no devolvió una imagen WebP válida.',
  ],
  'O AI Horde retornou uma imagem incompleta.': [
    'AI Horde returned an incomplete image.',
    'AI Horde devolvió una imagen incompleta.',
  ],
  'A imagem do AI Horde excede o limite de 10 MiB.': [
    'The AI Horde image exceeds the 10 MiB limit.',
    'La imagen de AI Horde supera el límite de 10 MiB.',
  ],
  'A NVIDIA devolveu uma imagem inválida. Tente gerar novamente.': [
    'NVIDIA returned an invalid image. Try generating again.',
    'NVIDIA devolvió una imagen no válida. Intenta generarla de nuevo.',
  ],
  'A NVIDIA demorou para gerar a imagem. Tente novamente.': [
    'NVIDIA took too long to generate the image. Try again.',
    'NVIDIA tardó en generar la imagen. Inténtalo de nuevo.',
  ],
  'A geração da imagem foi cancelada.': [
    'Image generation was canceled.',
    'La generación de la imagen se canceló.',
  ],
  'A NVIDIA atingiu o limite de pedidos. Aguarde um pouco e tente novamente.': [
    'NVIDIA reached its request limit. Wait a moment and try again.',
    'NVIDIA alcanzó el límite de solicitudes. Espera un poco e inténtalo de nuevo.',
  ],
  'O FLUX.1 Schnell não está disponível no momento. Tente novamente mais tarde.': [
    'FLUX.1 Schnell is unavailable right now. Try again later.',
    'FLUX.1 Schnell no está disponible en este momento. Inténtalo más tarde.',
  ],
  'A NVIDIA não conseguiu gerar a imagem. Revise o pedido e tente novamente.': [
    'NVIDIA could not generate the image. Review the request and try again.',
    'NVIDIA no pudo generar la imagen. Revisa la solicitud e inténtalo de nuevo.',
  ],
  'A NVIDIA filtrou o resultado. Revise a descrição e tente novamente.': [
    'NVIDIA filtered the result. Review the description and try again.',
    'NVIDIA filtró el resultado. Revisa la descripción e inténtalo de nuevo.',
  ],
  'O FLUX.1 Schnell usa a proporção quadrada 1:1.': [
    'FLUX.1 Schnell uses the square 1:1 ratio.',
    'FLUX.1 Schnell usa la proporción cuadrada 1:1.',
  ],
  'Não foi possível conectar à NVIDIA. Verifique a conexão e tente novamente.': [
    'Could not connect to NVIDIA. Check the connection and try again.',
    'No se pudo conectar con NVIDIA. Revisa la conexión e inténtalo de nuevo.',
  ],

  // IA local
  'Processamento cancelado.': ['Processing canceled.', 'Procesamiento cancelado.'],
  'Não foi possível processar o desenho.': [
    'Could not process the drawing.',
    'No se pudo procesar el dibujo.',
  ],
  'Não foi possível selecionar este ponto. Tente clicar em outra parte do objeto.': [
    'Could not select this point. Try clicking another part of the object.',
    'No se pudo seleccionar este punto. Prueba a hacer clic en otra parte del objeto.',
  ],
  'Não foi possível aplicar a imagem. Reabra a ferramenta para trabalhar com o papel atual.': [
    'Could not apply the image. Reopen the tool to work with the current paper.',
    'No se pudo aplicar la imagen. Vuelve a abrir la herramienta para trabajar con el papel actual.',
  ],
  'Não foi possível aplicar o resultado.': [
    'Could not apply the result.',
    'No se pudo aplicar el resultado.',
  ],
  'Prévia do papel': ['Paper preview', 'Vista previa del papel'],
  'A ampliação 3× ultrapassa o limite de 8.192 px por lado ou 40 milhões de pixels.': [
    'The 3× upscale exceeds the limit of 8,192 px per side or 40 million pixels.',
    'La ampliación 3× supera el límite de 8192 px por lado o 40 millones de píxeles.',
  ],
  'Selecione o objeto no papel e reabra a ferramenta.': [
    'Select the object on the paper and reopen the tool.',
    'Selecciona el objeto en el papel y vuelve a abrir la herramienta.',
  ],
  'Cancelar processamento': ['Cancel processing', 'Cancelar procesamiento'],
  'Aplicar seleção': ['Apply selection', 'Aplicar selección'],
  'Aplicar em nova camada': ['Apply on new layer', 'Aplicar en capa nueva'],
  'Processar no aparelho': ['Process on this device', 'Procesar en el dispositivo'],
  'A prévia mostra o fundo transparente. Ao aplicar, a nova camada aparece e as originais ficam ocultas.':
    [
      'The preview shows the transparent background. When applied, the new layer appears and the originals are hidden.',
      'La vista previa muestra el fondo transparente. Al aplicar, aparece la capa nueva y las originales quedan ocultas.',
    ],
  'Clique no objeto para selecioná-lo. Pelo teclado, use as setas e confirme o ponto com Enter.': [
    'Click the object to select it. With the keyboard, use the arrows and confirm the point with Enter.',
    'Haz clic en el objeto para seleccionarlo. Con el teclado, usa las flechas y confirma el punto con Intro.',
  ],
  'O preenchimento usa a seleção atual e o desenho ao redor. A nova camada conserva a imagem fora da seleção.':
    [
      'The fill uses the current selection and the surrounding drawing. The new layer keeps the image outside the selection.',
      'El relleno usa la selección actual y el dibujo alrededor. La capa nueva conserva la imagen fuera de la selección.',
    ],
  'O modelo triplica a largura e a altura. Ao aplicar, o papel ganha o novo tamanho e recebe uma nova camada.':
    [
      'The model triples the width and height. When applied, the paper gets the new size and a new layer.',
      'El modelo triplica el ancho y el alto. Al aplicar, el papel toma el nuevo tamaño y recibe una capa nueva.',
    ],
  'O resultado está pronto. O navegador não conseguiu mostrar a prévia.': [
    'The result is ready. The browser could not show the preview.',
    'El resultado está listo. El navegador no pudo mostrar la vista previa.',
  ],
  'Preparando o papel…': ['Preparing the paper…', 'Preparando el papel…'],
  'Prévia pronta.': ['Preview ready.', 'Vista previa lista.'],

  // Desenhe pra mim
  'O OpenRouter e o provedor escolhido por ele recebem': [
    'OpenRouter and the provider it chooses receive',
    'OpenRouter y el proveedor que elija reciben',
  ],
  'O OpenRouter e o Google Gemini recebem': [
    'OpenRouter and Google Gemini receive',
    'OpenRouter y Google Gemini reciben',
  ],
  'A NVIDIA recebe': ['NVIDIA receives', 'NVIDIA recibe'],
  'A Groq recebe': ['Groq receives', 'Groq recibe'],
  'a descrição, as dimensões do papel e as instruções de desenho.': [
    'the description, the paper dimensions and the drawing instructions.',
    'la descripción, las dimensiones del papel y las instrucciones de dibujo.',
  ],
  'A geração é gratuita e está sujeita aos limites do OpenRouter.': [
    'Generation is free and subject to OpenRouter limits.',
    'La generación es gratuita y está sujeta a los límites de OpenRouter.',
  ],
  'A geração pode usar seus créditos do OpenRouter.': [
    'Generation may use your OpenRouter credits.',
    'La generación puede usar tus créditos de OpenRouter.',
  ],
  'Sua chave e o pedido passam pela Cloudflare para a NVIDIA. O uso segue os limites da sua conta na NVIDIA.':
    [
      'Your key and the request pass through Cloudflare to NVIDIA. Usage follows the limits of your NVIDIA account.',
      'Tu clave y la solicitud pasan por Cloudflare hasta NVIDIA. El uso sigue los límites de tu cuenta de NVIDIA.',
    ],
  'O plano gratuito da Groq tem limites de uso.': [
    'The Groq free plan has usage limits.',
    'El plan gratuito de Groq tiene límites de uso.',
  ],
  'Não foi possível desenhar esta etapa.': [
    'Could not draw this step.',
    'No se pudo dibujar este paso.',
  ],
  'Não foi possível gerar a sequência.': [
    'Could not generate the sequence.',
    'No se pudo generar la secuencia.',
  ],
  'Não foi possível iniciar o desenho.': [
    'Could not start the drawing.',
    'No se pudo iniciar el dibujo.',
  ],
  'Gerando sequência…': ['Generating sequence…', 'Generando secuencia…'],
  'Geração cancelada.': ['Generation canceled.', 'Generación cancelada.'],
  'Fechar Desenhe pra mim': ['Close Draw for me', 'Cerrar Dibuja por mí'],
  'O envio inclui as sequências anteriores do desenho.': [
    'The request includes the previous sequences of the drawing.',
    'El envío incluye las secuencias anteriores del dibujo.',
  ],
  'Como funciona a opção gratuita': [
    'How the free option works',
    'Cómo funciona la opción gratuita',
  ],
  Sequência: ['Sequence', 'Secuencia'],
  'Nova sequência': ['New sequence', 'Secuencia nueva'],
  'Complementar sequência anterior': [
    'Add to previous sequence',
    'Completar la secuencia anterior',
  ],
  'O que você quer acrescentar?': ['What do you want to add?', '¿Qué quieres añadir?'],
  'Descreva o desenho': ['Describe the drawing', 'Describe el dibujo'],
  'Um caminho até a porta': ['A path to the door', 'Un camino hasta la puerta'],
  'Uma casinha com um jardim': ['A little house with a garden', 'Una casita con un jardín'],
  'Conectando…': ['Connecting…', 'Conectando…'],
  'Conectar ao OpenRouter': ['Connect to OpenRouter', 'Conectar con OpenRouter'],
  'A chave fica na memória desta aba.': [
    'The key stays in this tab’s memory.',
    'La clave se queda en la memoria de esta pestaña.',
  ],
  'A recuperação local está indisponível. Use uma chave para conectar sem sair do editor.': [
    'Local recovery is unavailable. Use a key to connect without leaving the editor.',
    'La recuperación local no está disponible. Usa una clave para conectar sin salir del editor.',
  ],
  'A autorização reabre o editor com o desenho da recuperação local.': [
    'Authorization reopens the editor with the drawing from local recovery.',
    'La autorización vuelve a abrir el editor con el dibujo de la recuperación local.',
  ],
  'Aguarde o desenho ser salvo para autorizar pelo OpenRouter.': [
    'Wait for the drawing to be saved to authorize through OpenRouter.',
    'Espera a que se guarde el dibujo para autorizar con OpenRouter.',
  ],
  'Casinha com sol': ['Little house with sun', 'Casita con sol'],
  'Sequência proposta': ['Proposed sequence', 'Secuencia propuesta'],
  'Sequência de desenho': ['Drawing sequence', 'Secuencia de dibujo'],
  'Progresso do desenho': ['Drawing progress', 'Progreso del dibujo'],
  '{feitas} de {total} etapas': ['{feitas} of {total} steps', '{feitas} de {total} pasos'],
  '1 etapa. O desenho ganha uma camada própria.': [
    '1 step. The drawing gets its own layer.',
    '1 paso. El dibujo tiene su propia capa.',
  ],
  '{total} etapas. O desenho ganha uma camada própria.': [
    '{total} steps. The drawing gets its own layer.',
    '{total} pasos. El dibujo tiene su propia capa.',
  ],
  'Etapas do desenho': ['Drawing steps', 'Pasos del dibujo'],
  '(concluída)': ['(done)', '(completado)'],
  'Cancelar geração': ['Cancel generation', 'Cancelar generación'],
  'Enviar e gerar sequência': ['Send and generate sequence', 'Enviar y generar secuencia'],
  'Iniciar demonstração': ['Start demo', 'Iniciar demostración'],
  'Aplicar sequência': ['Apply sequence', 'Aplicar secuencia'],
  'Voltar à descrição': ['Back to description', 'Volver a la descripción'],
  'Iniciar de novo': ['Start again', 'Empezar de nuevo'],
  'Complementar desenho': ['Add to drawing', 'Completar dibujo'],
  'O papel mudou. Gere outra sequência para o papel atual.': [
    'The paper changed. Generate another sequence for the current paper.',
    'El papel cambió. Genera otra secuencia para el papel actual.',
  ],
  'Desenhando…': ['Drawing…', 'Dibujando…'],
  'Desenho pausado.': ['Drawing paused.', 'Dibujo en pausa.'],
  'Desenho cancelado. As etapas já feitas ficam no papel.': [
    'Drawing canceled. Steps already done stay on the paper.',
    'Dibujo cancelado. Los pasos ya hechos se quedan en el papel.',
  ],
  'A edição atual mudou. Inicie de novo para desenhar no papel atual.': [
    'The current edit changed. Start again to draw on the current paper.',
    'La edición actual cambió. Empieza de nuevo para dibujar en el papel actual.',
  ],
  'Desenho concluído. Use Desfazer para voltar uma etapa.': [
    'Drawing finished. Use Undo to go back one step.',
    'Dibujo terminado. Usa Deshacer para volver un paso.',
  ],
  'Aguarde o papel ficar pronto e tente novamente.': [
    'Wait for the paper to be ready and try again.',
    'Espera a que el papel esté listo e inténtalo de nuevo.',
  ],
  'O desenho mudou. Gere uma nova sequência.': [
    'The drawing changed. Generate a new sequence.',
    'El dibujo cambió. Genera una secuencia nueva.',
  ],
  'Termine a edição atual antes de iniciar.': [
    'Finish the current edit before starting.',
    'Termina la edición actual antes de empezar.',
  ],
  'Não foi possível abrir a autorização do OpenRouter. Tente novamente.': [
    'Could not open the OpenRouter authorization. Try again.',
    'No se pudo abrir la autorización de OpenRouter. Inténtalo de nuevo.',
  ],
  'A tentativa de conexão com o OpenRouter venceu ou é inválida. Conecte novamente.': [
    'The OpenRouter connection attempt expired or is invalid. Connect again.',
    'El intento de conexión con OpenRouter caducó o no es válido. Vuelve a conectar.',
  ],
  'Não foi possível concluir a conexão com o OpenRouter. Conecte novamente.': [
    'Could not complete the OpenRouter connection. Connect again.',
    'No se pudo completar la conexión con OpenRouter. Vuelve a conectar.',
  ],
  'Abra o Rabisco por HTTPS ou no localhost para conectar o OpenRouter.': [
    'Open Rabisco over HTTPS or on localhost to connect OpenRouter.',
    'Abre Rabisco por HTTPS o en localhost para conectar OpenRouter.',
  ],
  'A conexão com o OpenRouter foi cancelada.': [
    'The OpenRouter connection was canceled.',
    'La conexión con OpenRouter se canceló.',
  ],
  'Gratuito (OpenRouter)': ['Free (OpenRouter)', 'Gratuito (OpenRouter)'],
  'Gemini 3.1 Flash-Lite (créditos)': [
    'Gemini 3.1 Flash-Lite (credits)',
    'Gemini 3.1 Flash-Lite (créditos)',
  ],
  'Escolha uma das opções de modelo do Rabisco.': [
    'Choose one of the Rabisco model options.',
    'Elige una de las opciones de modelo de Rabisco.',
  ],
  'O OpenRouter devolveu uma resposta vazia.': [
    'OpenRouter returned an empty response.',
    'OpenRouter devolvió una respuesta vacía.',
  ],
  'A resposta do OpenRouter excedeu o limite de tamanho.': [
    'The OpenRouter response exceeded the size limit.',
    'La respuesta de OpenRouter superó el límite de tamaño.',
  ],
  'A geração do desenho foi cancelada.': [
    'Drawing generation was canceled.',
    'La generación del dibujo se canceló.',
  ],
  'Escolha um dos provedores de desenho do Rabisco.': [
    'Choose one of the Rabisco drawing providers.',
    'Elige uno de los proveedores de dibujo de Rabisco.',
  ],
  'O contexto do desenho está inválido. Gere uma nova sequência.': [
    'The drawing context is invalid. Generate a new sequence.',
    'El contexto del dibujo no es válido. Genera una secuencia nueva.',
  ],
  'A descrição e os planos anteriores excedem o limite do pedido de desenho.': [
    'The description and previous plans exceed the drawing request limit.',
    'La descripción y los planes anteriores superan el límite de la solicitud de dibujo.',
  ],
  'A NVIDIA ainda está processando este pedido. Aguarde antes de tentar novamente.': [
    'NVIDIA is still processing this request. Wait before trying again.',
    'NVIDIA todavía está procesando esta solicitud. Espera antes de volver a intentarlo.',
  ],
  'O desenho ficou incompleto. Peça uma sequência mais simples.': [
    'The drawing came out incomplete. Ask for a simpler sequence.',
    'El dibujo quedó incompleto. Pide una secuencia más sencilla.',
  ],
  'O modelo não devolveu um plano de desenho. Revise a descrição e tente novamente.': [
    'The model did not return a drawing plan. Review the description and try again.',
    'El modelo no devolvió un plan de dibujo. Revisa la descripción e inténtalo de nuevo.',
  ],
  'O modelo devolveu um plano de desenho inválido. Tente novamente.': [
    'The model returned an invalid drawing plan. Try again.',
    'El modelo devolvió un plan de dibujo no válido. Inténtalo de nuevo.',
  ],
  'A camada de desenho excede o limite de 96 MiB do histórico. Diminua o papel.': [
    'The drawing layer exceeds the 96 MiB history limit. Make the paper smaller.',
    'La capa de dibujo supera el límite de 96 MiB del historial. Reduce el papel.',
  ],
  'Use um plano de desenho da versão 1 com os campos versão e passos.': [
    'Use a version 1 drawing plan with the version and steps fields.',
    'Usa un plan de dibujo de la versión 1 con los campos versión y pasos.',
  ],
  'Escolha um modelo de desenho do provedor selecionado.': [
    'Choose a drawing model from the selected provider.',
    'Elige un modelo de dibujo del proveedor seleccionado.',
  ],
  Chaminé: ['Chimney', 'Chimenea'],

  // Tutor Rabi
  Perguntar: ['Ask', 'Preguntar'],
  'Envia a pergunta e o tamanho do papel ao OpenRouter e': [
    'Sends the question and the paper size to OpenRouter and',
    'Envía la pregunta y el tamaño del papel a OpenRouter y',
  ],
  'Inclui as mensagens recentes desta conversa.': [
    'Includes the recent messages of this conversation.',
    'Incluye los mensajes recientes de esta conversación.',
  ],
  'Inclui a imagem acima.': ['Includes the image above.', 'Incluye la imagen de arriba.'],
  'O pedido pode usar créditos.': [
    'The request may use credits.',
    'La solicitud puede usar créditos.',
  ],
  'Usar {ferramenta}': ['Use {ferramenta}', 'Usar {ferramenta}'],
  Lição: ['Lesson', 'Lección'],
  Lições: ['Lessons', 'Lecciones'],
  'Traçar por cima': ['Trace over', 'Calcar encima'],
  'Etapa {atual} de {total}': ['Step {atual} of {total}', 'Paso {atual} de {total}'],
  'Etapa concluída': ['Step done', 'Paso completado'],
  'Etapa anterior': ['Previous step', 'Paso anterior'],
  'Próxima etapa': ['Next step', 'Paso siguiente'],
  Você: ['You', 'Tú'],
  'Adicionar guia': ['Add guide', 'Añadir guía'],
  'Esta guia se refere ao papel anterior à edição. Peça outra se precisar.': [
    'This guide refers to the paper before the edit. Ask for another one if needed.',
    'Esta guía se refiere al papel anterior a la edición. Pide otra si la necesitas.',
  ],
  'Pergunta para o Rabi': ['Question for Rabi', 'Pregunta para Rabi'],
  'Chave OpenRouter': ['OpenRouter key', 'Clave de OpenRouter'],
  'A chave fica na memória desta aba e autoriza o pedido no OpenRouter. Conectar recarrega o editor.':
    [
      'The key stays in this tab’s memory and authorizes the request on OpenRouter. Connecting reloads the editor.',
      'La clave se queda en la memoria de esta pestaña y autoriza la solicitud en OpenRouter. Conectar recarga el editor.',
    ],
  'Prévia do papel para enviar com a pergunta': [
    'Paper preview to send with the question',
    'Vista previa del papel para enviar con la pregunta',
  ],
  'Remover imagem': ['Remove image', 'Quitar imagen'],
  'Olhar meu desenho': ['Look at my drawing', 'Mirar mi dibujo'],
  'ao provedor escolhido para o modelo gratuito.': [
    'to the provider chosen for the free model.',
    'al proveedor elegido para el modelo gratuito.',
  ],
  'ao Google Gemini.': ['to Google Gemini.', 'a Google Gemini.'],
  'Cancelar pergunta': ['Cancel question', 'Cancelar pregunta'],
  'Enviar pergunta e imagem': ['Send question and image', 'Enviar pregunta e imagen'],
  'Enviar pergunta': ['Send question', 'Enviar pregunta'],
  'Rabi está preparando as dicas…': [
    'Rabi is preparing the tips…',
    'Rabi está preparando los consejos…',
  ],
  'Fechar Tutor Rabi': ['Close Rabi Tutor', 'Cerrar Tutor Rabi'],
  'Conversa reiniciada para o novo papel.': [
    'Conversation restarted for the new paper.',
    'Conversación reiniciada para el papel nuevo.',
  ],
  'O papel mudou. Envie a pergunta de novo.': [
    'The paper changed. Send the question again.',
    'El papel cambió. Envía la pregunta de nuevo.',
  ],
  'O papel mudou. Capture uma nova prévia para enviar a imagem.': [
    'The paper changed. Capture a new preview to send the image.',
    'El papel cambió. Captura una vista previa nueva para enviar la imagen.',
  ],
  'Não foi possível conectar ao OpenRouter.': [
    'Could not connect to OpenRouter.',
    'No se pudo conectar con OpenRouter.',
  ],
  'Termine a edição atual antes de capturar a prévia.': [
    'Finish the current edit before capturing the preview.',
    'Termina la edición actual antes de capturar la vista previa.',
  ],
  'Não foi possível preparar a prévia do papel.': [
    'Could not prepare the paper preview.',
    'No se pudo preparar la vista previa del papel.',
  ],
  'Aguarde o papel ficar pronto e envie a pergunta de novo.': [
    'Wait for the paper to be ready and send the question again.',
    'Espera a que el papel esté listo y envía la pregunta de nuevo.',
  ],
  'Não foi possível receber uma resposta do Rabi.': [
    'Could not get an answer from Rabi.',
    'No se pudo recibir una respuesta de Rabi.',
  ],
  'Pergunta cancelada.': ['Question canceled.', 'Pregunta cancelada.'],
  'O papel mudou. Peça uma nova guia.': [
    'The paper changed. Ask for a new guide.',
    'El papel cambió. Pide una guía nueva.',
  ],
  'Termine a edição atual antes de adicionar uma guia.': [
    'Finish the current edit before adding a guide.',
    'Termina la edición actual antes de añadir una guía.',
  ],
  'Guia adicionada. Desenhe na camada de prática acima dela.': [
    'Guide added. Draw on the practice layer above it.',
    'Guía añadida. Dibuja en la capa de práctica encima de ella.',
  ],
  'Não foi possível adicionar a guia.': ['Could not add the guide.', 'No se pudo añadir la guía.'],
  'O Rabi devolveu uma resposta inválida. Tente novamente.': [
    'Rabi returned an invalid answer. Try again.',
    'Rabi devolvió una respuesta no válida. Inténtalo de nuevo.',
  ],
  'O histórico enviado ao Rabi ultrapassa os limites ou está inválido.': [
    'The history sent to Rabi exceeds the limits or is invalid.',
    'El historial enviado a Rabi supera los límites o no es válido.',
  ],
  'A prévia enviada ao Rabi precisa ser uma imagem PNG ou WebP válida.': [
    'The preview sent to Rabi must be a valid PNG or WebP image.',
    'La vista previa enviada a Rabi debe ser una imagen PNG o WebP válida.',
  ],
  'A prévia enviada ao Rabi pode ter até 500 KiB.': [
    'The preview sent to Rabi can be up to 500 KiB.',
    'La vista previa enviada a Rabi puede tener hasta 500 KiB.',
  ],
  'A prévia enviada ao Rabi pode ter até 512 pixels por lado.': [
    'The preview sent to Rabi can be up to 512 pixels per side.',
    'La vista previa enviada a Rabi puede tener hasta 512 píxeles por lado.',
  ],
  'O Rabi demorou para responder. Tente novamente.': [
    'Rabi took too long to answer. Try again.',
    'Rabi tardó en responder. Inténtalo de nuevo.',
  ],
  'O pedido ao Rabi foi cancelado.': [
    'The request to Rabi was canceled.',
    'La solicitud a Rabi se canceló.',
  ],
  'O modelo escolhido não está disponível para o Rabi no momento. Tente novamente.': [
    'The chosen model is not available for Rabi right now. Try again.',
    'El modelo elegido no está disponible para Rabi en este momento. Inténtalo de nuevo.',
  ],
  'O OpenRouter atingiu o limite de pedidos. Aguarde um pouco e tente novamente.': [
    'OpenRouter reached its request limit. Wait a moment and try again.',
    'OpenRouter alcanzó el límite de solicitudes. Espera un poco e inténtalo de nuevo.',
  ],
  'O OpenRouter não conseguiu responder ao Rabi. Tente novamente.': [
    'OpenRouter could not answer Rabi. Try again.',
    'OpenRouter no pudo responder a Rabi. Inténtalo de nuevo.',
  ],
  'O guia visual do Rabi está inválido. Tente novamente ou peça apenas dicas em texto.': [
    'Rabi’s visual guide is invalid. Try again or ask only for text tips.',
    'La guía visual de Rabi no es válida. Inténtalo de nuevo o pide solo consejos en texto.',
  ],
  'Não foi possível conectar ao OpenRouter. Verifique sua conexão e tente novamente.': [
    'Could not connect to OpenRouter. Check your connection and try again.',
    'No se pudo conectar con OpenRouter. Revisa tu conexión e inténtalo de nuevo.',
  ],
  'A resposta do Rabi ficou incompleta. Tente uma pergunta mais simples.': [
    'Rabi’s answer came out incomplete. Try a simpler question.',
    'La respuesta de Rabi quedó incompleta. Prueba con una pregunta más sencilla.',
  ],
  'O modelo não devolveu uma resposta ao Rabi. Revise a pergunta e tente novamente.': [
    'The model did not return an answer to Rabi. Review the question and try again.',
    'El modelo no devolvió una respuesta a Rabi. Revisa la pregunta e inténtalo de nuevo.',
  ],

  // Lições do Rabi
  'Casinha de formas': ['House of shapes', 'Casita de formas'],
  'Combine retângulos, linhas e elipses para montar uma casa e seu entorno.': [
    'Combine rectangles, lines and ellipses to build a house and its surroundings.',
    'Combina rectángulos, líneas y elipses para armar una casa y su entorno.',
  ],
  'Trace a parede': ['Draw the wall', 'Traza la pared'],
  'Use Retângulo do canto de cima à esquerda ao canto de baixo à direita. Pressione Enter para confirmar.':
    [
      'Use Rectangle from the top-left corner to the bottom-right corner. Press Enter to confirm.',
      'Usa Rectángulo desde la esquina superior izquierda hasta la inferior derecha. Pulsa Intro para confirmar.',
    ],
  'Monte o telhado': ['Build the roof', 'Arma el tejado'],
  'Ligue as duas pontas do beiral ao topo e faça os dois trechos horizontais até a parede. Confirme cada linha com Enter.':
    [
      'Connect both eave tips to the top and draw the two horizontal pieces to the wall. Confirm each line with Enter.',
      'Une las dos puntas del alero con la cima y traza los dos tramos horizontales hasta la pared. Confirma cada línea con Intro.',
    ],
  'Abra a porta': ['Open the door', 'Abre la puerta'],
  'Faça um retângulo estreito com a base alinhada à da parede. Pressione Enter para confirmar.': [
    'Draw a narrow rectangle with its base aligned to the wall’s. Press Enter to confirm.',
    'Haz un rectángulo estrecho con la base alineada con la de la pared. Pulsa Intro para confirmar.',
  ],
  'Desenhe a janela e o sol': ['Draw the window and the sun', 'Dibuja la ventana y el sol'],
  'Use Elipse para desenhar a janela redonda e o sol à direita da casa. Confirme cada elipse com Enter.':
    [
      'Use Ellipse to draw the round window and the sun to the right of the house. Confirm each ellipse with Enter.',
      'Usa Elipse para dibujar la ventana redonda y el sol a la derecha de la casa. Confirma cada elipse con Intro.',
    ],
  'Confira sua casa': ['Check your house', 'Revisa tu casa'],
  'Trace o chão com Linha. Depois oculte o guia pelo olho da camada e confira se as pontas do telhado se encontram.':
    [
      'Draw the ground with Line. Then hide the guide with the layer eye and check that the roof tips meet.',
      'Traza el suelo con Línea. Después oculta la guía con el ojo de la capa y revisa si las puntas del tejado se encuentran.',
    ],
  'Telhado esquerdo': ['Left roof', 'Tejado izquierdo'],
  'Telhado direito': ['Right roof', 'Tejado derecho'],
  'Beiral esquerdo': ['Left eave', 'Alero izquierdo'],
  'Beiral direito': ['Right eave', 'Alero derecho'],
  'Chão esquerdo': ['Left ground', 'Suelo izquierdo'],
  'Chão direito': ['Right ground', 'Suelo derecho'],
  'Uma caixa em perspectiva': ['A box in perspective', 'Una caja en perspectiva'],
  'Dê profundidade à caixa fazendo as arestas recuarem em direção a um ponto de fuga.': [
    'Give the box depth by making its edges recede toward a vanishing point.',
    'Da profundidad a la caja haciendo que las aristas retrocedan hacia un punto de fuga.',
  ],
  'Encontre o ponto de fuga': ['Find the vanishing point', 'Encuentra el punto de fuga'],
  'A marca pequena na linha horizontal é o ponto de fuga. Observe como as três diagonais do guia se encontram ali.':
    [
      'The small mark on the horizontal line is the vanishing point. Notice how the three diagonals of the guide meet there.',
      'La pequeña marca en la línea horizontal es el punto de fuga. Observa cómo las tres diagonales de la guía se encuentran allí.',
    ],
  'Desenhe a frente da caixa': ['Draw the front of the box', 'Dibuja el frente de la caja'],
  'Contorne o retângulo maior, embaixo à esquerda do ponto de fuga. Pressione Enter para confirmar.':
    [
      'Trace the larger rectangle, below and to the left of the vanishing point. Press Enter to confirm.',
      'Contornea el rectángulo mayor, abajo a la izquierda del punto de fuga. Pulsa Intro para confirmar.',
    ],
  'Faça três arestas recuarem': ['Make three edges recede', 'Haz retroceder tres aristas'],
  'Comece nos dois cantos de cima e no canto de baixo à direita. Siga as diagonais do guia até as arestas de trás. Confirme cada linha com Enter.':
    [
      'Start at the two top corners and the bottom-right corner. Follow the guide diagonals to the back edges. Confirm each line with Enter.',
      'Empieza en las dos esquinas de arriba y en la de abajo a la derecha. Sigue las diagonales de la guía hasta las aristas de atrás. Confirma cada línea con Intro.',
    ],
  'Feche as faces visíveis': ['Close the visible faces', 'Cierra las caras visibles'],
  'Una as pontas de trás com uma linha horizontal no topo e uma vertical na lateral direita. Confirme cada linha com Enter.':
    [
      'Join the back tips with a horizontal line on top and a vertical one on the right side. Confirm each line with Enter.',
      'Une las puntas de atrás con una línea horizontal arriba y una vertical en el lateral derecho. Confirma cada línea con Intro.',
    ],
  'Confira a profundidade': ['Check the depth', 'Revisa la profundidad'],
  'Oculte o guia pelo olho da camada. Veja se as diagonais apontam para o mesmo lugar e se você consegue distinguir a frente, o topo e a lateral.':
    [
      'Hide the guide with the layer eye. See whether the diagonals point to the same place and whether you can tell the front, top and side apart.',
      'Oculta la guía con el ojo de la capa. Mira si las diagonales apuntan al mismo lugar y si distingues el frente, la parte de arriba y el lateral.',
    ],
  'Ponto de fuga': ['Vanishing point', 'Punto de fuga'],
  'Profundidade esquerda': ['Left depth', 'Profundidad izquierda'],
  'Profundidade do topo': ['Top depth', 'Profundidad superior'],
  'Profundidade da base': ['Bottom depth', 'Profundidad inferior'],
  'Topo de trás': ['Back top', 'Parte superior trasera'],
  'Lateral de trás': ['Back side', 'Lateral trasero'],
  'Luz e sombra na esfera': ['Light and shadow on a sphere', 'Luz y sombra en la esfera'],
  'Use três tons da mesma cor para mostrar o volume da esfera e sua sombra no chão.': [
    'Use three shades of the same color to show the sphere’s volume and its shadow on the ground.',
    'Usa tres tonos del mismo color para mostrar el volumen de la esfera y su sombra en el suelo.',
  ],
  'Marque a forma': ['Mark the shape', 'Marca la forma'],
  'Observe a seta que vem do alto à esquerda. Contorne a elipse maior para desenhar a esfera e pressione Enter.':
    [
      'Notice the arrow coming from the top left. Trace the larger ellipse to draw the sphere and press Enter.',
      'Observa la flecha que viene de arriba a la izquierda. Contornea la elipse mayor para dibujar la esfera y pulsa Intro.',
    ],
  'Pinte o tom médio': ['Paint the mid tone', 'Pinta el tono medio'],
  'Escolha um tom médio e preencha a esfera. Use o Balde dentro do contorno fechado.': [
    'Choose a mid tone and fill the sphere. Use the Bucket inside the closed outline.',
    'Elige un tono medio y rellena la esfera. Usa el Bote dentro del contorno cerrado.',
  ],
  'Coloque luz e sombra': ['Add light and shadow', 'Pon luz y sombra'],
  'Use um tom mais claro na parte de cima à esquerda. Escureça o lado de baixo à direita, acompanhando a curva do guia.':
    [
      'Use a lighter shade on the top left. Darken the bottom right side, following the guide curve.',
      'Usa un tono más claro arriba a la izquierda. Oscurece el lado de abajo a la derecha, siguiendo la curva de la guía.',
    ],
  'Pinte a sombra no chão': ['Paint the shadow on the ground', 'Pinta la sombra en el suelo'],
  'Faça uma elipse achatada no lado oposto à luz. Escureça a região onde a esfera encosta no chão.':
    [
      'Draw a flattened ellipse on the side opposite the light. Darken where the sphere touches the ground.',
      'Haz una elipse achatada en el lado opuesto a la luz. Oscurece la zona donde la esfera toca el suelo.',
    ],
  'Confira a direção da luz': ['Check the light direction', 'Revisa la dirección de la luz'],
  'Oculte o guia pelo olho da camada. Veja se a parte mais clara aponta para o alto à esquerda e se a sombra no chão cai para o lado oposto.':
    [
      'Hide the guide with the layer eye. See whether the lightest part points to the top left and the ground shadow falls to the opposite side.',
      'Oculta la guía con el ojo de la capa. Mira si la parte más clara apunta arriba a la izquierda y si la sombra en el suelo cae hacia el lado opuesto.',
    ],
  'Sombra no chão': ['Ground shadow', 'Sombra en el suelo'],
  'Direção da luz': ['Light direction', 'Dirección de la luz'],
  'Ponta da seta de luz': ['Light arrow tip', 'Punta de la flecha de luz'],
  'Ponta inferior da seta': ['Lower arrow tip', 'Punta inferior de la flecha'],
  'Curva entre luz e sombra': ['Curve between light and shadow', 'Curva entre luz y sombra'],
  'Balde e tolerância': ['Bucket and tolerance', 'Bote y tolerancia'],
  'Clique dentro de uma área fechada. Aumente Tolerância para incluir tons parecidos. Com Amostrar todas as camadas, o Balde usa o que você vê para escolher a área e pinta na camada ativa.':
    [
      'Click inside a closed area. Raise Tolerance to include similar shades. With Sample all layers, the Bucket uses what you see to choose the area and paints on the active layer.',
      'Haz clic dentro de un área cerrada. Sube la Tolerancia para incluir tonos parecidos. Con Muestrear todas las capas, el Bote usa lo que ves para elegir el área y pinta en la capa activa.',
    ],
  'Arraste a Seleção retangular sobre a parte que quer editar. Para acompanhar um contorno irregular, use Laço. Na Varinha mágica, Shift acrescenta à seleção e Alt retira.':
    [
      'Drag the Rectangular selection over the part you want to edit. To follow an irregular outline, use Lasso. With the Magic wand, Shift adds to the selection and Alt removes.',
      'Arrastra la Selección rectangular sobre la parte que quieres editar. Para seguir un contorno irregular, usa Lazo. En la Varita mágica, Mayús añade a la selección y Alt quita.',
    ],
  'No painel Camadas, clique em uma camada para desenhar nela. Use o olho para mudar a visibilidade, o cadeado para bloquear edições e arraste a camada para mudar sua ordem.':
    [
      'In the Layers panel, click a layer to draw on it. Use the eye to change visibility, the lock to block edits, and drag the layer to change its order.',
      'En el panel Capas, haz clic en una capa para dibujar en ella. Usa el ojo para cambiar la visibilidad, el candado para bloquear ediciones y arrastra la capa para cambiar su orden.',
    ],
  'No cartão Seu traço, aumente Estabilizar para o pincel acompanhar o ponteiro com menos tremor. Experimente um valor baixo primeiro e observe a linha tracejada enquanto desenha.':
    [
      'In the Your stroke card, raise Stabilize so the brush follows the pointer with less tremor. Try a low value first and watch the dashed line while you draw.',
      'En la tarjeta Tu trazo, sube Estabilizar para que el pincel siga al puntero con menos temblor. Prueba primero un valor bajo y observa la línea discontinua mientras dibujas.',
    ],
  'Em Exibir › Simetria, escolha como repetir o traço. O modo radial divide o papel em fatias. Arraste o centro roxo para reposicionar a origem das cópias.':
    [
      'In View › Symmetry, choose how to repeat the stroke. Radial mode divides the paper into slices. Drag the purple center to move the origin of the copies.',
      'En Ver › Simetría, elige cómo repetir el trazo. El modo radial divide el papel en porciones. Arrastra el centro morado para mover el origen de las copias.',
    ],
  'Em Início › Filtros, escolha Converter em ASCII. Ajuste Colunas e o conjunto de caracteres na prévia. Use Criar camada de texto para editar os caracteres depois.':
    [
      'In Home › Filters, choose Convert to ASCII. Adjust Columns and the character set in the preview. Use Create text layer to edit the characters later.',
      'En Inicio › Filtros, elige Convertir en ASCII. Ajusta Columnas y el conjunto de caracteres en la vista previa. Usa Crear capa de texto para editar los caracteres después.',
    ],
  'Formas geométricas': ['Geometric shapes', 'Formas geométricas'],
  'Arraste no papel para definir a forma. Use Shift durante o arrasto do Retângulo ou da Elipse para fazer quadrados ou círculos. Enter confirma e Esc descarta a forma pendente.':
    [
      'Drag on the paper to set the shape. Hold Shift while dragging a Rectangle or Ellipse to make squares or circles. Enter confirms and Esc discards the pending shape.',
      'Arrastra en el papel para definir la forma. Usa Mayús al arrastrar el Rectángulo o la Elipse para hacer cuadrados o círculos. Intro confirma y Esc descarta la forma pendiente.',
    ],
  'Reaproveitar uma cor': ['Reuse a color', 'Reutilizar un color'],
  'Clique no papel com o Conta-gotas para usar a cor como Cor 1. O botão direito define a Cor 2. Ative Amostrar todas as camadas nos controles do Balde para amostrar a composição.':
    [
      'Click the paper with the Eyedropper to use the color as Color 1. The right button sets Color 2. Turn on Sample all layers in the Bucket controls to sample the composition.',
      'Haz clic en el papel con el Cuentagotas para usar el color como Color 1. El botón derecho define el Color 2. Activa Muestrear todas las capas en los controles del Bote para muestrear la composición.',
    ],
  'Desenho pixel a pixel': ['Pixel-by-pixel drawing', 'Dibujo píxel a píxel'],
  'Em Exibir › Pixel art, ligue Modo pixel art e amplie o papel. O Lápis desenha um pixel inteiro por vez. A grade ajuda a enxergar cada célula enquanto você trabalha.':
    [
      'In View › Pixel art, turn on Pixel art mode and zoom in. The Pencil draws one whole pixel at a time. The grid helps you see each cell while you work.',
      'En Ver › Pixel art, activa el Modo pixel art y amplía el papel. El Lápiz dibuja un píxel entero cada vez. La cuadrícula ayuda a ver cada celda mientras trabajas.',
    ],

  // Avisos do editor
  'A camada ativa não está no documento.': [
    'The active layer is not in the document.',
    'La capa activa no está en el documento.',
  ],
  'A camada está vazia: não há o que alinhar.': [
    'The layer is empty: there is nothing to align.',
    'La capa está vacía: no hay nada que alinear.',
  ],
  'A camada está vazia: não há o que transformar.': [
    'The layer is empty: there is nothing to transform.',
    'La capa está vacía: no hay nada que transformar.',
  ],
  'A imagem era maior que o papel e foi reduzida para caber, numa camada nova.': [
    'The image was larger than the paper and was scaled down to fit, on a new layer.',
    'La imagen era más grande que el papel y se redujo para caber, en una capa nueva.',
  ],
  'Arquivo .rabisco salvo, com todas as camadas. Abra-o de novo em Arquivo › Abrir.': [
    '.rabisco file saved with all layers. Open it again from File › Open.',
    'Archivo .rabisco guardado con todas las capas. Ábrelo de nuevo en Archivo › Abrir.',
  ],
  'Arraste a imagem para posicionar. Enter confirma, Esc descarta.': [
    'Drag the image into place. Enter confirms, Esc discards.',
    'Arrastra la imagen para colocarla. Intro confirma, Esc descarta.',
  ],
  'As camadas já estão distribuídas por igual.': [
    'The layers are already evenly distributed.',
    'Las capas ya están distribuidas por igual.',
  ],
  'As camadas serão unidas numa imagem só. Para continuar editando depois, salve também em .rabisco.':
    [
      'The layers will be merged into a single image. To keep editing later, also save as .rabisco.',
      'Las capas se unirán en una sola imagen. Para seguir editando después, guarda también en .rabisco.',
    ],
  'Camadas exportadas: um PNG por camada, num arquivo .zip.': [
    'Layers exported: one PNG per layer, in a .zip file.',
    'Capas exportadas: un PNG por capa, en un archivo .zip.',
  ],
  'Cópia mesclada de todas as camadas visíveis.': [
    'Merged copy of all visible layers.',
    'Copia combinada de todas las capas visibles.',
  ],
  'Editor encerrado.': ['Editor closed.', 'Editor cerrado.'],
  'Encerre a medição em andamento primeiro.': [
    'Finish the measurement in progress first.',
    'Termina primero la medición en curso.',
  ],
  'Escolha 3 ou mais camadas com desenho (Ctrl+clique na lista) para distribuir.': [
    'Choose 3 or more layers with drawings (Ctrl+click in the list) to distribute.',
    'Elige 3 o más capas con dibujo (Ctrl+clic en la lista) para distribuir.',
  ],
  'Essa camada não está mais no documento.': [
    'That layer is no longer in the document.',
    'Esa capa ya no está en el documento.',
  ],
  'Essa seleção tem detalhes demais para virar um contorno.': [
    'This selection has too much detail to become an outline.',
    'Esta selección tiene demasiados detalles para convertirse en contorno.',
  ],
  'Esta camada está bloqueada. Desbloqueie no painel Camadas para pintar nela.': [
    'This layer is locked. Unlock it in the Layers panel to paint on it.',
    'Esta capa está bloqueada. Desbloquéala en el panel Capas para pintar en ella.',
  ],
  'Esta camada está bloqueada. Desbloqueie para transformar.': [
    'This layer is locked. Unlock it to transform.',
    'Esta capa está bloqueada. Desbloquéala para transformarla.',
  ],
  'Esta camada está oculta. Mostre-a no painel Camadas (o olho) para pintar nela.': [
    'This layer is hidden. Show it in the Layers panel (the eye) to paint on it.',
    'Esta capa está oculta. Muéstrala en el panel Capas (el ojo) para pintar en ella.',
  ],
  'Esta etapa não alterou o desenho. Gere outra sequência para continuar.': [
    'This step did not change the drawing. Generate another sequence to continue.',
    'Este paso no cambió el dibujo. Genera otra secuencia para continuar.',
  ],
  'Filtro cancelado.': ['Filter canceled.', 'Filtro cancelado.'],
  'Não foi possível concluir o preenchimento.': [
    'Could not complete the fill.',
    'No se pudo completar el relleno.',
  ],
  'Não foi possível executar o filtro.': [
    'Could not run the filter.',
    'No se pudo ejecutar el filtro.',
  ],
  'Não foi possível iniciar a área de desenho.': [
    'Could not start the drawing area.',
    'No se pudo iniciar el área de dibujo.',
  ],
  'Não foi possível ler o resultado do filtro.': [
    'Could not read the filter result.',
    'No se pudo leer el resultado del filtro.',
  ],
  'Não foi possível mostrar a área de desenho.': [
    'Could not show the drawing area.',
    'No se pudo mostrar el área de dibujo.',
  ],
  'Não foi possível preparar a transformação.': [
    'Could not prepare the transformation.',
    'No se pudo preparar la transformación.',
  ],
  'Não foi possível receber a área do balde.': [
    'Could not get the bucket area.',
    'No se pudo recibir el área del bote.',
  ],
  'Não há camada abaixo para mesclar.': [
    'There is no layer below to merge.',
    'No hay capa debajo para combinar.',
  ],
  'Nenhuma medição foi iniciada.': [
    'No measurement was started.',
    'No se inició ninguna medición.',
  ],
  'O autosave não está disponível. Salve seu trabalho em PNG.': [
    'Autosave is not available. Save your work as PNG.',
    'El guardado automático no está disponible. Guarda tu trabajo en PNG.',
  ],
  'O desenho mudou durante a conversão. Abra o conversor novamente.': [
    'The drawing changed during conversion. Open the converter again.',
    'El dibujo cambió durante la conversión. Abre el conversor de nuevo.',
  ],
  'O desenho mudou durante o cálculo. Abra o filtro novamente.': [
    'The drawing changed during the calculation. Open the filter again.',
    'El dibujo cambió durante el cálculo. Abre el filtro de nuevo.',
  ],
  'O desenho mudou. Abra o filtro novamente para atualizar a prévia.': [
    'The drawing changed. Open the filter again to update the preview.',
    'El dibujo cambió. Abre el filtro de nuevo para actualizar la vista previa.',
  ],
  'O desenho precisa de pelo menos uma camada de desenho.': [
    'The drawing needs at least one drawing layer.',
    'El dibujo necesita al menos una capa de dibujo.',
  ],
  'O desenho precisa de pelo menos uma camada.': [
    'The drawing needs at least one layer.',
    'El dibujo necesita al menos una capa.',
  ],
  'O filtro devolveu um recorte de tamanho diferente.': [
    'The filter returned a crop of a different size.',
    'El filtro devolvió un recorte de otro tamaño.',
  ],
  'O filtro não alterou os pixels.': [
    'The filter did not change the pixels.',
    'El filtro no cambió los píxeles.',
  ],
  'O worker do balde falhou.': ['The bucket worker failed.', 'El proceso del bote falló.'],
  'Os pixels da imagem não correspondem às dimensões.': [
    'The image pixels do not match the dimensions.',
    'Los píxeles de la imagen no coinciden con las dimensiones.',
  ],
  'PNG exportado. Seu rabisco está pronto para levar.': [
    'PNG exported. Your doodle is ready to go.',
    'PNG exportado. Tu garabato está listo para llevar.',
  ],
  'Para desenhar, escolha uma camada de desenho ou a máscara do ajuste.': [
    'To draw, choose a drawing layer or the adjustment mask.',
    'Para dibujar, elige una capa de dibujo o la máscara del ajuste.',
  ],
  'Preenchimento cancelado.': ['Fill canceled.', 'Relleno cancelado.'],
  'Régua de desenho guardada.': ['Drawing ruler put away.', 'Regla de dibujo guardada.'],
  'Régua de desenho: comece o traço perto da borda para ele sair reto.': [
    'Drawing ruler: start the stroke near its edge to make it straight.',
    'Regla de dibujo: empieza el trazo cerca del borde para que salga recto.',
  ],
  'Selecione uma parte do desenho primeiro.': [
    'Select part of the drawing first.',
    'Selecciona primero una parte del dibujo.',
  ],
  'Seleção copiada como PNG.': ['Selection copied as PNG.', 'Selección copiada como PNG.'],
  'Seleção copiada neste editor.': [
    'Selection copied in this editor.',
    'Selección copiada en este editor.',
  ],
  'Seleção recortada. Use Colar para reposicionar.': [
    'Selection cut. Use Paste to place it again.',
    'Selección recortada. Usa Pegar para colocarla de nuevo.',
  ],
  'Seu último rabisco foi recuperado. Continue de onde parou.': [
    'Your last doodle was recovered. Pick up where you left off.',
    'Se recuperó tu último garabato. Sigue donde lo dejaste.',
  ],
  'Use Ctrl+V para colar uma imagem ou Colar de… para escolher um arquivo.': [
    'Use Ctrl+V to paste an image or Paste from… to choose a file.',
    'Usa Ctrl+V para pegar una imagen o Pegar desde… para elegir un archivo.',
  ],
  'Use Editar ASCII no painel Camadas para alterar os caracteres desta camada.': [
    'Use Edit ASCII in the Layers panel to change this layer’s characters.',
    'Usa Editar ASCII en el panel Capas para cambiar los caracteres de esta capa.',
  ],
  'Use Mesclar visíveis para aplicar os ajustes à imagem composta.': [
    'Use Merge visible to apply the adjustments to the composite image.',
    'Usa Combinar visibles para aplicar los ajustes a la imagen compuesta.',
  ],
  'Use Mesclar visíveis para incorporar a máscara do ajuste à imagem.': [
    'Use Merge visible to bake the adjustment mask into the image.',
    'Usa Combinar visibles para incorporar la máscara del ajuste a la imagen.',
  ],
  'Use valores de inclinação entre −89° e 89°.': [
    'Use skew values between −89° and 89°.',
    'Usa valores de inclinación entre −89° y 89°.',
  ],
  'Voltou ao traço como você desenhou.': [
    'Back to the stroke as you drew it.',
    'Volvió al trazo tal como lo dibujaste.',
  ],
  'Os ajustes serão aplicados a uma imagem achatada. Salve em .rabisco para manter as camadas editáveis.':
    [
      'Adjustments will be applied to a flattened image. Save as .rabisco to keep layers editable.',
      'Los ajustes se aplicarán a una imagen aplanada. Guarda en .rabisco para mantener las capas editables.',
    ],

  // Componentes
  'Mostrar só esta camada': ['Show only this layer', 'Mostrar solo esta capa'],
  'Ocultar (Alt+clique: mostrar só esta)': [
    'Hide (Alt+click: show only this one)',
    'Ocultar (Alt+clic: mostrar solo esta)',
  ],
  'Tirar efeitos': ['Remove effects', 'Quitar efectos'],
  '✨ Virar adesivo': ['✨ Make a sticker', '✨ Convertir en pegatina'],
  'Transformação livre disponível para camadas com pixels': [
    'Free transform is available for layers with pixels',
    'Transformación libre disponible para capas con píxeles',
  ],
  'Transformação livre: mover, escalar e girar (Ctrl+T)': [
    'Free transform: move, scale and rotate (Ctrl+T)',
    'Transformación libre: mover, escalar y girar (Ctrl+T)',
  ],
  'Balde (F)': ['Bucket (F)', 'Bote (F)'],
  'Gradiente (G)': ['Gradient (G)', 'Degradado (G)'],
  'Mover ponto': ['Move point', 'Mover punto'],
  'Clique na grade para adicionar um ponto ou arraste um ponto para criar uma curva.': [
    'Click the grid to add a point or drag a point to make a curve.',
    'Haz clic en la cuadrícula para añadir un punto o arrastra un punto para crear una curva.',
  ],
  'Arraste um ponto para movê-lo. Com o ponto ativo, também é possível usar as setas do teclado na grade.':
    [
      'Drag a point to move it. With the point active, you can also use the arrow keys on the grid.',
      'Arrastra un punto para moverlo. Con el punto activo, también puedes usar las flechas del teclado en la cuadrícula.',
    ],
  'Clique em um ponto para removê-lo do contorno.': [
    'Click a point to remove it from the outline.',
    'Haz clic en un punto para quitarlo del contorno.',
  ],
  'Grade de desenho da forma': ['Shape drawing grid', 'Cuadrícula de dibujo de la forma'],
  'Prévia da forma': ['Shape preview', 'Vista previa de la forma'],
  'Informe o nome da forma.': ['Enter the shape name.', 'Indica el nombre de la forma.'],
  'Defina um traçado para salvar a forma.': [
    'Draw a path to save the shape.',
    'Define un trazado para guardar la forma.',
  ],
  'Não foi possível salvar a forma.': ['Could not save the shape.', 'No se pudo guardar la forma.'],
  'Forma adicionada às favoritas.': ['Shape added to favorites.', 'Forma añadida a favoritas.'],
  'Forma removida das favoritas.': ['Shape removed from favorites.', 'Forma quitada de favoritas.'],
  'O arquivo excede o tamanho permitido para uma biblioteca de formas.': [
    'The file exceeds the size allowed for a shape library.',
    'El archivo supera el tamaño permitido para una biblioteca de formas.',
  ],
  'Não foi possível exportar as formas.': [
    'Could not export the shapes.',
    'No se pudieron exportar las formas.',
  ],
  'Use três ou seis dígitos hexadecimais.': [
    'Use three or six hex digits.',
    'Usa tres o seis dígitos hexadecimales.',
  ],
  'Use um número inteiro de 0 a {maximo}.': [
    'Use a whole number from 0 to {maximo}.',
    'Usa un número entero de 0 a {maximo}.',
  ],
  'Não foi possível salvar a cor. Tente novamente.': [
    'Could not save the color. Try again.',
    'No se pudo guardar el color. Inténtalo de nuevo.',
  ],
  'O navegador deixou a chave disponível só nesta sessão.': [
    'The browser kept the key only for this session.',
    'El navegador dejó la clave disponible solo en esta sesión.',
  ],
  'Conferindo a chave no AI Horde…': [
    'Checking the key on AI Horde…',
    'Comprobando la clave en AI Horde…',
  ],
  'FLUX.1 Schnell gera uma imagem a partir da descrição e do estilo. Sua chave e o pedido passam pela Cloudflare para a NVIDIA. O uso segue os limites da sua conta na NVIDIA.':
    [
      'FLUX.1 Schnell generates an image from the description and style. Your key and the request pass through Cloudflare to NVIDIA. Usage follows the limits of your NVIDIA account.',
      'FLUX.1 Schnell genera una imagen a partir de la descripción y el estilo. Tu clave y la solicitud pasan por Cloudflare hasta NVIDIA. El uso sigue los límites de tu cuenta de NVIDIA.',
    ],
  'A fila sem conta tem menor prioridade.': [
    'The queue without an account has lower priority.',
    'La cola sin cuenta tiene menor prioridad.',
  ],
  'O provedor compartilha a imagem e a descrição das gerações anônimas por texto.': [
    'The provider shares the image and description of anonymous text generations.',
    'El proveedor comparte la imagen y la descripción de las generaciones anónimas por texto.',
  ],
  'Subexposição de cor': ['Color burn', 'Subexposición de color'],
  'Superexposição de cor': ['Color dodge', 'Sobreexposición de color'],
  'Luz forte': ['Hard light', 'Luz fuerte'],
  'Luz suave': ['Soft light', 'Luz suave'],
  'Ampliar com IA': ['Upscale with AI', 'Ampliar con IA'],
  'Distribuir camadas': ['Distribute layers', 'Distribuir capas'],

  // Atalhos
  'Abrir imagem': ['Open image', 'Abrir imagen'],
  'Salvar PNG': ['Save PNG', 'Guardar PNG'],
  'Desfazer / refazer': ['Undo / redo', 'Deshacer / rehacer'],
  'Copiar / recortar / colar': ['Copy / cut / paste', 'Copiar / cortar / pegar'],
  'Propriedades / redimensionar e inclinar': [
    'Properties / resize and skew',
    'Propiedades / redimensionar e inclinar',
  ],
  'Ampliar / reduzir': ['Zoom in / out', 'Ampliar / reducir'],
  'Ctrl+roda ou pinça': ['Ctrl+wheel or pinch', 'Ctrl+rueda o pellizco'],
  'Zoom no ponto do cursor ou toque': [
    'Zoom at the cursor or touch point',
    'Zoom en el punto del cursor o del toque',
  ],
  'Réguas / grade': ['Rulers / grid', 'Reglas / cuadrícula'],
  'Nova camada / duplicar camada': ['New layer / duplicate layer', 'Capa nueva / duplicar capa'],
  'Mesclar abaixo / agrupar camada': ['Merge down / group layer', 'Combinar abajo / agrupar capa'],
  'Descer / subir a camada': ['Move layer down / up', 'Bajar / subir la capa'],
  'Transformação livre / mover camada': [
    'Free transform / move layer',
    'Transformación libre / mover capa',
  ],
  'Colar na camada atual / copiar mesclado': [
    'Paste on current layer / copy merged',
    'Pegar en la capa actual / copiar combinado',
  ],
  'Entrar / sair da tela inteira': [
    'Enter / exit full screen',
    'Entrar / salir de pantalla completa',
  ],
  'Confirmar / descartar forma ou imagem flutuante': [
    'Confirm / discard floating shape or image',
    'Confirmar / descartar forma o imagen flotante',
  ],
  'Usar o conta-gotas temporariamente': [
    'Use the eyedropper temporarily',
    'Usar el cuentagotas temporalmente',
  ],
  'Confirmar / descartar texto': ['Confirm / discard text', 'Confirmar / descartar texto'],
  'Setas / Shift+setas': ['Arrows / Shift+arrows', 'Flechas / Mayús+flechas'],
  'Mover seleção 1 px / 10 px': ['Move selection 1 px / 10 px', 'Mover selección 1 px / 10 px'],
  'Shift e arraste': ['Shift and drag', 'Mayús y arrastrar'],
  'Restringir ângulo ou manter proporção': [
    'Constrain angle or keep proportions',
    'Restringir ángulo o mantener proporción',
  ],
  'Ctrl e arraste': ['Ctrl and drag', 'Ctrl y arrastrar'],
  'Duplicar seleção': ['Duplicate selection', 'Duplicar selección'],
  'Espaço e arraste / botão do meio': [
    'Space and drag / middle button',
    'Espacio y arrastrar / botón central',
  ],
  'Deslocar a visualização': ['Pan the view', 'Desplazar la vista'],
  'Diminuir / aumentar a espessura': [
    'Decrease / increase thickness',
    'Disminuir / aumentar el grosor',
  ],
  'Estabilizar menos / mais o traço': [
    'Stabilize the stroke less / more',
    'Estabilizar menos / más el trazo',
  ],
  'Ligar / desligar a simetria': ['Turn symmetry on / off', 'Activar / desactivar la simetría'],
  'Mostrar / guardar a régua de desenho': [
    'Show / put away the drawing ruler',
    'Mostrar / guardar la regla de dibujo',
  ],
  'Trocar Cor 1 e Cor 2': ['Swap Color 1 and Color 2', 'Intercambiar Color 1 y Color 2'],
  'Lápis / pincel / aerógrafo': ['Pencil / brush / airbrush', 'Lápiz / pincel / aerógrafo'],
  'Borracha / balde / conta-gotas': [
    'Eraser / bucket / eyedropper',
    'Borrador / bote / cuentagotas',
  ],
  'Lupa / texto': ['Magnifier / text', 'Lupa / texto'],
  'Seleção retangular / laço': ['Rectangular selection / lasso', 'Selección rectangular / lazo'],
  'Formas / retângulo / elipse': ['Shapes / rectangle / ellipse', 'Formas / rectángulo / elipse'],

  // Ferramentas
  'Cor hexadecimal inválida.': ['Invalid hex color.', 'Color hexadecimal no válido.'],
  'A seleção combinada tem detalhes demais.': [
    'The combined selection has too much detail.',
    'La selección combinada tiene demasiados detalles.',
  ],
  'Essa área tem detalhes demais para a varinha. Diminua a tolerância ou desligue "toda a imagem".':
    [
      'This area has too much detail for the wand. Lower the tolerance or turn off "whole image".',
      'Esta área tiene demasiados detalles para la varita. Baja la tolerancia o desactiva "toda la imagen".',
    ],
};
