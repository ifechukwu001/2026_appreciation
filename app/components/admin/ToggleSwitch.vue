<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
  disabled?: boolean
  labelledby?: string
  describedby?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function toggle() {
  if (props.disabled) {
    return
  }
  emit('update:modelValue', !props.modelValue)
}
</script>

<template>
  <button
    type="button"
    role="switch"
    class="toggle"
    :class="{ 'is-on': modelValue }"
    :aria-checked="modelValue"
    :aria-labelledby="labelledby"
    :aria-describedby="describedby"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="toggle-thumb" aria-hidden="true" />
  </button>
</template>

<style scoped>
.toggle {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  width: 2.75rem;
  height: 1.55rem;
  padding: 0.15rem;
  background: #0b0710;
  border: 1px solid rgb(241 233 220 / 22%);
  border-radius: 999px;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.toggle.is-on {
  background: #3f1f58;
  border-color: rgb(214 180 106 / 52%);
}

.toggle:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.toggle-thumb {
  width: 1.1rem;
  height: 1.1rem;
  background: #b6adbf;
  border-radius: 999px;
  transition:
    transform 0.22s var(--ease-luxe),
    background-color 0.18s ease;
}

.toggle.is-on .toggle-thumb {
  background: var(--color-gold);
  transform: translateX(1.18rem);
}
</style>
