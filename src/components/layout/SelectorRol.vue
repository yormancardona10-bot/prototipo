<script setup lang="ts">
import { UserRound } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { ROLES } from '@/lib/normativa'
import type { Rol } from '@/data/types'
import { cn } from '@/lib/cn'

withDefaults(defineProps<{ clase?: string }>(), { clase: '' })

const store = useSisgesstStore()

function cambiar(evento: Event): void {
  store.despachar({ tipo: 'cambiarRol', rol: (evento.target as HTMLSelectElement).value as Rol })
}
</script>

<template>
  <div :class="cn('flex items-center gap-2', clase)">
    <UserRound aria-hidden class="size-4 shrink-0 text-apagado" />
    <label for="rol-activo" class="sr-only">Rol activo de la demo</label>
    <select
      id="rol-activo"
      :value="store.estado.rol"
      :title="store.rolInfo?.descripcion"
      class="select-tactico h-9 w-full min-w-36 text-xs"
      @change="cambiar"
    >
      <option v-for="item in ROLES" :key="item.id" :value="item.id">{{ item.nombre }}</option>
    </select>
  </div>
</template>
