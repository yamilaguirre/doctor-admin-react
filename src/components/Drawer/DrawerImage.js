import React, { useRef, useEffect, useState } from 'react';

export function DrawableImagePoints({ imageSrc, onPointDrawn, part, preloadedPoints, view }){
  const canvasRef = useRef(null);
  const [context, setContext] = useState(null);
  const [selectedColor, setSelectedColor] = useState('#FF0000');
  const [pointSize, setPointSize] = useState(10);
  const [scaleFactor, setScaleFactor] = useState(1);
  
  // Colores disponibles (máximo 6)
  const availableColors = [
    '#FF0000', // Rojo
    '#00FF00', // Verde
    '#0000FF', // Azul
    '#FFFF00', // Amarillo
    '#FF00FF', // Magenta
    '#00FFFF', // Cian
  ];
  
  // Inicializar el canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    setContext(ctx);
    
    // Cargar la imagen en el canvas
    const image = new Image();
    image.src = imageSrc;
    image.onload = () => {
      // Establecer el tamaño real del canvas para que coincida con la imagen
      canvas.width = image.width;
      canvas.height = image.height;
  
      ctx.drawImage(image, 0, 0, image.width, image.height);
  
      let scale = 1;
      
      // Establecer el tamaño visual del canvas (sin afectar a las coordenadas internas)
      if (['CABEZA', 'TORSO', 'MANO_IZQUIERDA', 'MANO_DERECHA', 'PIE_IZQUIERDO', 'PIE_DERECHO'].includes(part)) {
        scale = 4/5;
        canvas.style.width = `${image.width * scale}px`;
        canvas.style.height = `${image.height * scale}px`;
      } else {
        scale = 1/3;
        canvas.style.width = `${image.width * scale}px`;
        canvas.style.height = `${image.height * scale}px`;
      }
      
      // Guardar el factor de escala para usarlo en la conversión de coordenadas
      setScaleFactor(scale);
      
      // Redibujar puntos precargados
      preloadedPoints.forEach(point => {
        ctx.save();
        ctx.fillStyle = point.color + '80'; // 50% opacidad
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    };
  }, [imageSrc, part, preloadedPoints]);
  
  // Función para dibujar un punto
  const drawPoint = (e) => {
    if (!context) return;
    
    const { offsetX, offsetY } = getCoordinates(e);
    
    // Guardar el estado actual del canvas para poder restaurarlo después
    context.save();
    
    // Configurar el estilo del punto (semitransparente)
    context.fillStyle = selectedColor + '80'; // 80 en hexadecimal es aproximadamente 50% de opacidad
    context.beginPath();
    context.arc(offsetX, offsetY, pointSize, 0, Math.PI * 2);
    context.fill();
    
    // Restaurar el estado previo
    context.restore();
    
    // Notificar al componente padre sobre el punto dibujado
    if (onPointDrawn) {
      onPointDrawn({
        x: offsetX,
        y: offsetY,
        size: pointSize,
        color: selectedColor
      });
    }
  };
  
  // Obtener coordenadas ajustadas teniendo en cuenta la escala
  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    // Calcular las coordenadas según el tipo de evento
    let clientX, clientY;
    
    if (e.type.includes('touch')) {
      // Evento táctil
      const touch = e.touches[0] || e.changedTouches[0];
      clientX = touch.clientX;
      clientY = touch.clientY;
    } else {
      // Evento de ratón
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    // Calcular la posición relativa al canvas
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    // Ajustar según la escala para obtener las coordenadas reales en el canvas
    return {
      offsetX: Math.round(x / scaleFactor),
      offsetY: Math.round(y / scaleFactor)
    };
  };
  
  // Función para limpiar el dibujo
  const clearDrawing = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Recargar la imagen original
    const image = new Image();
    image.src = imageSrc;
    image.onload = () => {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
  };
  
  return (
    <div className={`${view ? 'drawable-container' : "flex flex-col items-center justify-center"}`}>
      <canvas
        ref={canvasRef}
        className={`drawable-canvas border border-dashed border-subMain ${view ?  "w-full" : ''}`}
        onClick={drawPoint}
        onTouchEnd={drawPoint}
      />
  
      <div className={`flex flex-col ${view ? 'space-y-2 mt-2' : 'items-center space-y-4 w-72'}`}>
        {/* Selector de tamaño de punto */}
        <div className= {`flex items-center space-x-2 ${view ? 'w-full' : ''}`}>
          <span className="text-sm">Tamaño:</span>
          <input
            type="range"
            min="1"
            max="50"
            value={pointSize}
            onChange={(e) => setPointSize(parseInt(e.target.value))}
            className={`${view ? "w-full" : "flex-grow"}`}
          />
          <span className="text-sm w-8">{pointSize}px</span>
        </div>
  
        {/* Paleta de colores */}
        <div className={`flex space-x-2 ${view ? '' : 'justify-center'}`}>
          {availableColors.map((color) => (
            <button
              key={color}
              style={{
                backgroundColor: color,
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                border: selectedColor === color ? '2px solid black' : '1px solid #ccc'
              }}
              onClick={() => setSelectedColor(color)}
              title={color}
            />
          ))}
        </div>
  
        {/* Botón de limpiar */}
        <button 
          className={`w-full hover:opacity-80 bg-subMain text-white text-sm font-medium rounded ${view ?'flex-rows transitions gap-4 px-2 py-4': 'transition px-4 py-2'}`}
          onClick={clearDrawing}
        >
          Limpiar
        </button>
      </div>
    </div>
  );  
};

export function BodyOverlayViewer({ part, setOpenSubModal, setSelectPart, styles, bodyParts, points = [] }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      const { width, height } = container.getBoundingClientRect();

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (points.points && points.points.length > 0) {
        points.points.forEach(point => {
          const x = (point.x / 100) * canvas.width;
          const y = (point.y / 100) * canvas.height;
          const size = point.size ?? 8;

          ctx.beginPath();
          ctx.arc(x, y, size / 2, 0, Math.PI * 2);
          ctx.fillStyle = point.color ?? "red";
          ctx.globalAlpha = 0.5;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        });
      }
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(container);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [points]);

  return (
    <div
      key={part}
      ref={containerRef}
      style={{ ...styles.sector, ...bodyParts[part] }}
      className="relative border border-dashed border-subMain cursor-pointer"
      onClick={() => {
        setOpenSubModal(true);
        setSelectPart(part);
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: points.y_canva,
          left: points.x_canva,
          width: points.width,
          height: points.height,
          zIndex: 30,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
