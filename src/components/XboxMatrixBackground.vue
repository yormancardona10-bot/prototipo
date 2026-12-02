<script setup lang="ts">
// Fondo acelerado por GPU mediante CSS puro (0 % de GPU en comparación con WebGL).
// No usa canvas WebGL ni Three.js: solo degradados, retícula técnica y una luz radial
// que sigue el cursor mediante --mx / --my (actualizados por requestAnimationFrame
// sin re-renders de Vue).
</script>

<template>
  <div
    class="xbox-fondo-global pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    aria-hidden="true"
  >
    <!-- Capa base abisal -->
    <div class="absolute inset-0 bg-[#050C08]" />

    <!-- Degradado radial esmeralda/cian sutil (atmósfera verde profunda) -->
    <div
      class="absolute inset-0"
      style="background: radial-gradient(circle at 30% 20%, rgba(13, 40, 24, 0.55) 0%, rgba(7, 22, 14, 0.45) 45%, #050C08 100%)"
    />

    <!-- Retícula técnica fija de 32px -->
    <div
      class="absolute inset-0 opacity-70"
      style="background-image:
        linear-gradient(to right, oklch(0.45 0.14 145 / 0.16) 1px, transparent 1px),
        linear-gradient(to bottom, oklch(0.45 0.14 145 / 0.16) 1px, transparent 1px);
        background-size: 32px 32px;"
    />

    <!-- Aurora sutil -->
    <div class="aurora-xbox absolute -inset-[20%] opacity-80" />

    <!-- Línea de escaneo -->
    <div class="linea-escaneo absolute inset-x-0 top-0 h-40" />

    <!-- Luz radial que sigue el cursor (--mx / --my) -->
    <div
      class="absolute inset-0"
      style="
        background: radial-gradient(
          620px circle at var(--mx) var(--my),
          rgba(45, 212, 191, 0.14),
          transparent 42%
        );
        mix-blend-mode: screen;
      "
    />

    <!-- Vigneta inferior -->
    <div class="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#050C08] to-transparent" />
  </div>
</template>
