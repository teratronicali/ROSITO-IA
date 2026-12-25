# Panel del hogar — Diseño

Estado: **borrador para aprobación**. Lo marcado con *(propuesta)* lo definí yo; cámbialo si no te suena.

## Para qué
Que la casa no dependa de la memoria de nadie: no comprar doble, no pasar un pago, saber si las perras ya comieron y tener todo lo de la niña a la mano. *(propuesta: esta es mi lectura del objetivo)*

## Quiénes
Dos adultos, una niña (1 año 3 meses) y dos perras, en un apartamento en unidad residencial. Se usa sobre todo en una tablet que rota por la casa y en los celulares; también en computador.

## Cómo se construye
App web instalable, con la información sincronizada entre dispositivos (Next.js, Supabase, Vercel).
Descartado: Notion o Excel (no da la interfaz que se busca) y app de tiendas (más demora, costo y trámites).

## Módulos

### Hoy (inicio)
Comida de las perras, pagos por vencer, citas, entrenos y menú del día, pañales y mercado por acabarse.

### Plata
- Ingresos por quincena, de una o varias personas.
- Gastos y compras extras, con categoría y quién.
- Saldo disponible de la quincena y del mes.

### Pagos
- Cada pago es editable: nombre, categoría, valor (fijo o variable), frecuencia (única, quincenal, mensual, bimestral, trimestral, semestral, anual), fecha límite, fecha de pronto pago y responsable.
- Ejemplos: administración, servicios, impuestos, seguros, suscripciones.
- Calendario mensual y anual, con vista por quincena.
- Estados: pendiente, por vencer, vencido, pagado.
- Al marcar pagado se registra el gasto y se puede adjuntar el comprobante.

### Mercado
- Inventario por categorías: hay, queda poco, se acabó.
- Lo que queda poco o se acabó pasa a la lista de mercado.
- Repaso rápido antes de mercar, para no comprar doble.
- Lo comprado vuelve a "hay" y su costo se puede registrar como gasto.

### Perras
- Un toque para marcar cada comida, con hora y quién.
- Concentrado disponible y aviso para comprar.
- Vacunas, desparasitación y veterinario. *(propuesta)*

### Niña
- Crecimiento: peso, talla y perímetro cefálico, en gráficas frente a las curvas de la OMS (referencia, no diagnóstico).
- Salud: citas, pediatra, vacunas (esquema de Colombia, a verificar con el carné), medicinas y alergias.
- Día a día: comidas, sueño y alimentos nuevos.
- Desarrollo: logros y fotos.
- Cosas: pañales y aseo (conectados con mercado), ropa y tallas.
- Documentos, jardín y gasto total en ella.
- Se pueden agregar categorías propias.

### Entrenos
- Cada adulto sube el archivo semanal que le genera su Claude, con vista previa antes de guardar.
- Vista semanal en dos columnas; marcar cumplido, mover o editar.
- Subir de nuevo una semana reemplaza solo la de esa persona.

Formato *(propuesta, a validar con un ejemplo real de cada uno)*:

```json
{"persona": "", "semana_inicio": "AAAA-MM-DD",
 "sesiones": [{"fecha": "AAAA-MM-DD", "hora": "HH:MM", "tipo": "", "titulo": "",
   "duracion_min": 0,
   "ejercicios": [{"nombre": "", "series": 0, "repeticiones": "", "peso_o_ritmo": ""}],
   "notas": ""}]}
```

### Alimentación
Plan semanal de comidas, con ingredientes que se cruzan con el inventario. *(propuesta)*

## Acceso y privacidad *(propuesta)*
- Un usuario por adulto; la tablet queda con la sesión de la casa y se elige quién hace cada acción.
- Plata y pagos protegidos con PIN en la tablet.
- Datos, fotos y documentos privados. El repositorio solo guarda código, nunca datos de la familia.

## Diseño visual
Sigue el branding que entregarás. No se diseñan pantallas finales sin él. Botones grandes, pensado primero para tablet y celular.

## Por etapas *(propuesta)*
1. Base, usuarios, Hoy, mercado y perras.
2. Plata y pagos.
3. Niña.
4. Entrenos y alimentación.

## Fuera de la primera versión
Conexión con bancos, hacer pagos desde la app, notificaciones al celular, uso sin internet, apps de tiendas.

## Pendiente
- Branding.
- Si alguien más (niñera, empleada, visitas) usa la tablet y qué no debe ver.
- Un archivo de entreno de ejemplo de cada uno.
