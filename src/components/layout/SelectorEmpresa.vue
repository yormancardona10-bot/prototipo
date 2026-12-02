<script setup lang="ts">
import { Building2 } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { cn } from '@/lib/cn'

withDefaults(defineProps<{ clase?: string }>(), { clase: '' })

const store = useSisgesstStore()

function cambiar(evento: Event): void {
  const empresaId = (evento.target as HTMLSelectElement).value
  store.despachar({ tipo: 'cambiarEmpresa', empresaId })
}
</script>

<template>
  <div :class="cn('flex items-center gap-2', clase)">
    <Building2 aria-hidden class="size-4 shrink-0 text-apagado" />
    <label for="empresa-activa" class="sr-only">Empresa activa</label>
    <select
      id="empresa-activa"
      :value="store.estado.empresaActivaId"
      class="select-tactico h-9 w-full max-w-[15rem] text-xs"
      @change="cambiar"
    >
      <option v-for="empresa in store.estado.empresas" :key="empresa.id" :value="empresa.id">
        {{ empresa.nombre }}
      </option>
    </select>
  </div>
</template>
