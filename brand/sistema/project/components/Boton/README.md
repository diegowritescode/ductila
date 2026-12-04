# Boton

Un botón dice lo que pasa al tocarlo, con un verbo: «Correr», «Comparar», «Crear link», «Copiar».

- `variante="principal"` es `petroleo` y hay uno por pantalla: la acción que hace avanzar. En la pantalla de juego es «Correr».
- Sin variante es el botón normal: fondo `capa`, borde `linea`. Al pasar el cursor el borde pasa a `petroleo`.
- `variante="peligro"` solo para quitar algo del diseño. Texto y borde en `fragil`, fondo `capa`. Nunca relleno rojo.
- `chico` para la barra de herramientas del lienzo.
- Mientras una corrida está en curso, el botón principal se deshabilita y dice «Corriendo…». No hay indicador giratorio.
- Nunca «OK», «Aceptar» ni «Enviar». Nunca verde: `aguanto` es un estado, no una acción.
- Hoy mide 34 px de alto. En pantallas táctiles queda por debajo de los 44 px recomendados; ver «Lo que falta decidir» en la portada.
