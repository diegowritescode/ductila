# E-12 · City style exploration

A throwaway prototype for [E-12](../../docs/experiments/E-12-ciudad-y-lecciones.md): the same scene (1,000
requests per second reach an API that is a one-storey house; then three storeys) drawn in three visual
styles, plus a catalogue of every piece of the model as a city object.

```bash
node gen.ts       # runs both designs in the real engine, writes src/series.json
node build.mjs    # bundles three.js and the page into artifacts/experiments/e12-ciudad.html
```

Every moving thing comes from the engine run: utilisation, queue length, arrivals and rejections per tenth
of a second. Not product code: nothing here is imported by the app. The maquette style was ported to
`apps/web/components/lesson-city/` for the city version of lesson 1 (ADR-023).
