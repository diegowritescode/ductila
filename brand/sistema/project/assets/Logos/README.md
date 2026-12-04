# Logos

El logotipo de Ductila es **la d que cede**: la palabra en minúsculas con su primera letra doblada en la punta. Diego lo eligió el 3 de diciembre de 2026.

| Archivo | Qué es |
| --- | --- |
| `ductila-logo.svg` | El logotipo, para fondo claro. El símbolo es la primera letra. |
| `ductila-logo-dark.svg` | El logotipo para fondo oscuro. |
| `ductila-logo-on-petrol.svg` | El logotipo sobre petróleo: palabra en cal, doblez en cobre claro. |
| `ductila-mark.svg`, `ductila-mark-dark.svg` | El símbolo solo, 64 × 64. |
| `ductila-icon.svg` | Ícono: el símbolo al 60 % sobre un cuadrado petróleo de esquinas redondas. |
| `favicon.svg` | El símbolo, con tintas que cambian con el tema del navegador. |
| `mark-a…`, `logo-a…`, `icon-a…`, `mark-c…`, `logo-c…`, `icon-c…` | Las propuestas A y C, descartadas. Se guardan como registro. |
| `mark-b…`, `logo-b…`, `icon-b…` | La propuesta B como se presentó, con el símbolo delante de la palabra. La reemplaza `ductila-logo.svg`. |
| `ductila-word.svg`, `ductila-word-dark.svg` | La palabra sola, sin símbolo. Ya no se usa como logotipo. |

- Tintas en fondo claro: petróleo `#0F3B46` y cobre `#B8632B`. En fondo oscuro: verde agua `#7FD1C0` y cobre claro `#E39A63`. Sobre petróleo: cal `#F6F8F6` y cobre claro.
- Los archivos no usan `currentColor`: cada uno trae sus tintas.
- Las letras «uctila» están en curvas de Outfit 600; no necesitan la fuente.
- Tamaño mínimo: logotipo, 20 px de alto; símbolo, 16 px.
- Se generan con `node brand/build-brand.mjs <tools>` en el repositorio; los dibujos están en ese archivo.
