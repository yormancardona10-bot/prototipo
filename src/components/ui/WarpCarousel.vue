<script setup lang="ts">
export interface WarpCardDetail {
  'slider' | 'ring' | 'wave' | 'cross' | 'none'
}

export interface WarpCard {
  id?: string
  title: string
  value: string
  unit?: string
  footer?: string
  description?: string
  route?: string
  cta?: string
  rol?: 'coordinador' | 'gerente' | 'auditor'
  mesh?: string[]
  numeral?: [string, string]
  glow?: string
  detail?: WarpCardDetail
  accent?: string
  labels?: string[]
}
</script>