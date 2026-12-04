# Componente

Una pieza de la arquitectura en el lienzo 2D: su tipo, su nombre y cómo va.

- El borde dice el estado: `aguanto` (holgado), `cede` (cerca del límite) o `fragil` (sobrecargado). Las barras dicen lo mismo con cifras: uso en porcentaje y cola contra su límite.
- El cliente lleva borde punteado: solo hace llamadas, no tiene capacidad.
- El elegido lleva un anillo de 3 px en `cobre`, por fuera del borde, así el estado se sigue viendo.
- La letra de zona (A, B o C) va en la cabeza, a la derecha.
- Ancho fijo de 190 px. Un nombre largo se parte en dos líneas; no se recorta.
- En la vista isométrica la misma pieza es una estructura: el color muestra el uso, los tanques se llenan con la cola y las grietas aparecen con la sobrecarga sostenida. Lo que se recupera se ve distinto de lo que colapsa.
